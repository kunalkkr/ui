import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { TokenService } from '../token/token.service';
import { AuthService } from './auth.service';

/**
 * If access token is valid, allow immediately.
 * If expired but refresh token exists, attempt a silent refresh.
 * Otherwise redirect to login.
 */
function checkAuthOrRefresh() {
  const tokenService = inject(TokenService);
  const authService = inject(AuthService);
  const router = inject(Router);

  if (tokenService.isAuthenticated()) {
    return of(true);
  }

  const refreshToken = tokenService.getRefreshToken();
  if (refreshToken) {
    return authService.refreshToken().pipe(
      map(() => true),
      catchError(() => {
        tokenService.clearTokens();
        return of(router.createUrlTree(['/auth/login']));
      }),
    );
  }

  return of(router.createUrlTree(['/auth/login']));
}

export const authGuard: CanActivateFn = () => {
  return checkAuthOrRefresh();
};

export const cloudAccountGuard: CanActivateFn = () => {
  const tokenService = inject(TokenService);
  const router = inject(Router);

  return checkAuthOrRefresh().pipe(
    map(result => {
      if (result !== true) return result;
      if (tokenService.isSuperAdmin()) return true; // Super admin bypasses cloud check
      if (tokenService.getHasCloudAccounts()) return true;
      return router.createUrlTree(['/onboarding/setup-cloud']);
    }),
  );
};

export const adminGuard: CanActivateFn = () => {
  const tokenService = inject(TokenService);
  const router = inject(Router);

  return checkAuthOrRefresh().pipe(
    map(result => {
      if (result !== true) return result;
      if (tokenService.isAdmin()) return true;
      return router.createUrlTree(['/dashboard']);
    }),
  );
};

export const superAdminGuard: CanActivateFn = () => {
  const tokenService = inject(TokenService);
  const router = inject(Router);

  return checkAuthOrRefresh().pipe(
    map(result => {
      if (result !== true) return result;
      if (tokenService.isSuperAdmin()) return true;
      return router.createUrlTree(['/dashboard']);
    }),
  );
};

export const permissionGuard: CanActivateFn = (route) => {
  const tokenService = inject(TokenService);
  const router = inject(Router);

  return checkAuthOrRefresh().pipe(
    map(result => {
      if (result !== true) return result;

      const requiredPermission = route.data?.['permission'] as number | undefined;
      if (!requiredPermission) return true;

      // hasPermission() is impersonation-aware — checks impersonation permissions for SA
      if (tokenService.hasPermission(requiredPermission)) return true;
      return router.createUrlTree(['/dashboard']);
    }),
  );
};

export const saPermissionGuard: CanActivateFn = (route) => {
  const tokenService = inject(TokenService);
  const router = inject(Router);

  return checkAuthOrRefresh().pipe(
    map(result => {
      if (result !== true) return result;
      if (!tokenService.isSuperAdmin()) return router.createUrlTree(['/dashboard']);
      const requiredPermission = route.data?.['saPermission'] as number | undefined;
      if (!requiredPermission) return true;
      if (tokenService.hasSAPermission(requiredPermission)) return true;
      return router.createUrlTree(['/superadmin/dashboard']);
    }),
  );
};
