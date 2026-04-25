import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/models';
import { SuperAdminLoginRequest, SuperAdminLoginResponse } from '../../../core/models/super-admin.model';
import { TokenService } from '../../../core/token/token.service';
import { AuthStore } from '../../../core/auth/auth.store';

@Injectable({ providedIn: 'root' })
export class SuperAdminAuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenService = inject(TokenService);
  private readonly authStore = inject(AuthStore);
  private readonly baseUrl = environment.apiBaseUrl;

  login(request: SuperAdminLoginRequest): Observable<SuperAdminLoginResponse> {
    return this.http
      .post<ApiResponse<SuperAdminLoginResponse>>(`${this.baseUrl}/auth/superadmin/login`, request)
      .pipe(
        map(res => res.data),
        tap(data => {
          if (data.accessToken) {
            this.tokenService.setTokens(data.accessToken, data.refreshToken ?? '');
            // Decode JWT and populate auth store so sidebar/guards have SA RBAC claims
            const claims = this.tokenService.decodeToken();
            if (claims) {
              this.authStore.setClaims(claims);
            }
          }
        }),
      );
  }

  logout(): void {
    this.tokenService.clearTokens();
    this.tokenService.clearImpersonation();
    this.authStore.clearAuth();
  }
}
