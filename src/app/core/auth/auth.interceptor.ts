import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpErrorResponse, HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, filter, switchMap, take, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { TokenService } from '../token/token.service';
import { AuthService } from './auth.service';
import { AuthStore } from './auth.store';
import { ApiResponse } from '../models';

let isRefreshing = false;
const refreshTokenSubject = new BehaviorSubject<string | null>(null);

const LAST_ACTIVITY_KEY = 'vy_last_activity';

// Sliding refresh thresholds (refresh proactively before expiry)
const SA_REFRESH_THRESHOLD_MS = 3.5 * 60 * 1000;   // super admin: refresh at 3.5 min (5 min expiry)
const USER_REFRESH_THRESHOLD_MS = 12 * 60 * 1000;   // regular user: refresh at 12 min (15 min expiry)
const USER_IDLE_TIMEOUT_MS = 15 * 60 * 1000;        // regular user: idle logout at 15 min

const AUTH_SKIP_URLS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/verify-email', '/auth/verify-device', '/auth/resend-otp', '/auth/superadmin/refresh-token'];

export const authInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn) => {
  const tokenService = inject(TokenService);
  const authService = inject(AuthService);
  const authStore = inject(AuthStore);
  const router = inject(Router);
  const http = inject(HttpClient);

  // Skip auth header for auth endpoints
  if (AUTH_SKIP_URLS.some(url => req.url.includes(url))) {
    return next(req);
  }

  const token = tokenService.getAccessToken();
  let authReq = req;
  if (token) {
    const headers: Record<string, string> = { Authorization: `Bearer ${token}` };

    const impersonateTenantId = tokenService.getImpersonateTenant();
    if (impersonateTenantId) {
      headers['X-Impersonate-Tenant'] = impersonateTenantId;
    }

    authReq = req.clone({ setHeaders: headers });
  }

  return next(authReq).pipe(
    tap(() => {
      // Record activity time for idle tracking
      localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));

      // Sliding refresh — proactively refresh token before it expires
      if (!req.url.includes('/auth/superadmin/refresh-token') && !req.url.includes('/auth/refresh')) {
        if (tokenService.isSuperAdmin()) {
          slidingSuperAdminRefresh(tokenService, authStore, http);
        } else {
          slidingUserRefresh(tokenService, authStore, authService);
        }
      }
    }),
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && token) {
        if (tokenService.isSuperAdmin()) {
          return handleSuperAdmin401(tokenService, authStore, router);
        }
        return handleUser401(authReq, next, tokenService, authService, authStore, router);
      }
      return throwError(() => error);
    }),
  );
};

// ─── Super Admin Sliding Refresh ───────────────────────────────

function slidingSuperAdminRefresh(
  tokenService: TokenService,
  authStore: InstanceType<typeof AuthStore>,
  http: HttpClient,
): void {
  if (isRefreshing) return;
  if (tokenService.isTokenExpired()) return; // don't try to refresh an expired token

  const claims = tokenService.decodeToken();
  if (!claims) return;

  const tokenAge = Date.now() - (claims.iat * 1000);
  if (tokenAge < SA_REFRESH_THRESHOLD_MS) return;

  isRefreshing = true;
  const currentToken = tokenService.getAccessToken();

  http
    .post<ApiResponse<{ accessToken: string }>>(
      `${environment.apiBaseUrl}/auth/superadmin/refresh-token`,
      {},
      { headers: { Authorization: `Bearer ${currentToken}` } },
    )
    .subscribe({
      next: res => {
        tokenService.setTokens(res.data.accessToken, '');
        const newClaims = tokenService.decodeToken();
        if (newClaims) authStore.setClaims(newClaims);
        isRefreshing = false;
      },
      error: () => { isRefreshing = false; },
    });
}

// ─── Regular User Sliding Refresh ──────────────────────────────

function slidingUserRefresh(
  tokenService: TokenService,
  authStore: InstanceType<typeof AuthStore>,
  authService: AuthService,
): void {
  if (isRefreshing) return;
  if (tokenService.isTokenExpired()) return;

  const claims = tokenService.decodeToken();
  if (!claims) return;

  const tokenAge = Date.now() - (claims.iat * 1000);
  if (tokenAge < USER_REFRESH_THRESHOLD_MS) return;

  const refreshToken = tokenService.getRefreshToken();
  if (!refreshToken) return;

  isRefreshing = true;

  authService.refreshToken().subscribe({
    next: response => {
      const newClaims = tokenService.decodeToken();
      if (newClaims) authStore.setClaims(newClaims);
      isRefreshing = false;
    },
    error: () => { isRefreshing = false; },
  });
}

// ─── Super Admin 401 ───────────────────────────────────────────

function handleSuperAdmin401(
  tokenService: TokenService,
  authStore: InstanceType<typeof AuthStore>,
  router: Router,
): Observable<never> {
  tokenService.clearTokens();
  tokenService.clearImpersonation();
  authStore.clearAuth();
  router.navigate(['/auth/superadmin/login']);
  return throwError(() => new Error('Super admin session expired'));
}

// ─── Regular User 401 ──────────────────────────────────────────

function handleUser401(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
  tokenService: TokenService,
  authService: AuthService,
  authStore: InstanceType<typeof AuthStore>,
  router: Router,
): Observable<any> {
  // Check if user was idle too long — don't refresh, just logout
  const lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || '0');
  const idleTime = Date.now() - lastActivity;

  if (lastActivity > 0 && idleTime >= USER_IDLE_TIMEOUT_MS) {
    tokenService.clearTokens();
    authStore.clearAuth();
    localStorage.removeItem(LAST_ACTIVITY_KEY);
    router.navigate(['/auth/login']);
    return throwError(() => new Error('Session expired due to inactivity'));
  }

  // Not idle — attempt refresh (e.g., page reload)
  if (!isRefreshing) {
    isRefreshing = true;
    refreshTokenSubject.next(null);

    return authService.refreshToken().pipe(
      switchMap(response => {
        isRefreshing = false;
        refreshTokenSubject.next(response.accessToken);
        return next(req.clone({ setHeaders: { Authorization: `Bearer ${response.accessToken}` } }));
      }),
      catchError(err => {
        isRefreshing = false;
        tokenService.clearTokens();
        authStore.clearAuth();
        localStorage.removeItem(LAST_ACTIVITY_KEY);
        router.navigate(['/auth/login']);
        return throwError(() => err);
      }),
    );
  }

  return refreshTokenSubject.pipe(
    filter(token => token !== null),
    take(1),
    switchMap(token => next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }))),
  );
}
