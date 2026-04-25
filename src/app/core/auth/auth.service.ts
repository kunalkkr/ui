import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, AuthResponse, LoginRequest, RegisterRequest, RegisterResponse, VerifyEmailRequest, VerifyDeviceRequest, ResendOtpRequest, RefreshTokenRequest, LogoutRequest } from '../models';
import { TokenService } from '../token/token.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenService = inject(TokenService);
  private readonly baseUrl = environment.apiBaseUrl;

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.baseUrl}/auth/login`, request)
      .pipe(
        map(res => res.data),
        tap(data => {
          if (data.accessToken && data.refreshToken) {
            this.tokenService.setTokens(data.accessToken, data.refreshToken);
          }
        }),
      );
  }

  register(request: RegisterRequest): Observable<RegisterResponse> {
    return this.http
      .post<ApiResponse<RegisterResponse>>(`${this.baseUrl}/auth/register`, request)
      .pipe(map(res => res.data));
  }

  verifyEmail(request: VerifyEmailRequest): Observable<AuthResponse> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.baseUrl}/auth/verify-email`, request)
      .pipe(
        map(res => res.data),
        tap(data => {
          if (data.accessToken && data.refreshToken) {
            this.tokenService.setTokens(data.accessToken, data.refreshToken);
          }
        }),
      );
  }

  verifyDevice(request: VerifyDeviceRequest): Observable<AuthResponse> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.baseUrl}/auth/verify-device`, request)
      .pipe(
        map(res => res.data),
        tap(data => {
          if (data.accessToken && data.refreshToken) {
            this.tokenService.setTokens(data.accessToken, data.refreshToken);
          }
        }),
      );
  }

  resendOtp(request: ResendOtpRequest): Observable<void> {
    return this.http
      .post<ApiResponse<void>>(`${this.baseUrl}/auth/resend-otp`, request)
      .pipe(map(() => void 0));
  }

  refreshToken(): Observable<AuthResponse> {
    const refreshToken = this.tokenService.getRefreshToken();
    const request: RefreshTokenRequest = { refreshToken: refreshToken ?? '' };
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.baseUrl}/auth/refresh`, request)
      .pipe(
        map(res => res.data),
        tap(data => {
          if (data.accessToken && data.refreshToken) {
            this.tokenService.setTokens(data.accessToken, data.refreshToken);
            this.tokenService.setHasCloudAccounts(data.hasCloudAccounts);
          }
        }),
      );
  }

  logout(): Observable<void> {
    const refreshToken = this.tokenService.getRefreshToken();
    const body: LogoutRequest = { refreshToken: refreshToken ?? '' };
    return this.http
      .post<ApiResponse<void>>(`${this.baseUrl}/auth/logout`, body)
      .pipe(
        map(() => void 0),
        tap(() => this.tokenService.clearTokens()),
      );
  }

  logoutAll(): Observable<void> {
    return this.http
      .post<ApiResponse<void>>(`${this.baseUrl}/auth/logout-all`, {})
      .pipe(
        map(() => void 0),
        tap(() => this.tokenService.clearTokens()),
      );
  }
}
