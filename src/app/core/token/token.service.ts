import { Injectable } from '@angular/core';
import { jwtDecode } from 'jwt-decode';
import { JwtClaims } from '../models';
import { Permission } from '../models/enums.model';

const ACCESS_TOKEN_KEY = 'vy_access_token';
const REFRESH_TOKEN_KEY = 'vy_refresh_token';
const HAS_CLOUD_KEY = 'vy_has_cloud';
const DEVICE_ID_KEY = 'vy_device_id';
const IMPERSONATE_KEY = 'vy_impersonate_tenant';

// Backend role codes (matches Java enum integer codes)
const ROLE_SUPER_ADMIN = 0;
const ROLE_ADMIN = 1;

@Injectable({ providedIn: 'root' })
export class TokenService {
  getAccessToken(): string | null {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  setTokens(accessToken: string, refreshToken: string): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }

  clearTokens(): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(HAS_CLOUD_KEY);
    localStorage.removeItem('vy_last_activity');
  }

  setHasCloudAccounts(value: boolean): void {
    localStorage.setItem(HAS_CLOUD_KEY, String(value));
  }

  getHasCloudAccounts(): boolean {
    return localStorage.getItem(HAS_CLOUD_KEY) === 'true';
  }

  /**
   * Get or create a persistent device ID for this browser.
   * Survives across sessions — only cleared if localStorage is wiped.
   */
  getDeviceId(): string {
    let deviceId = localStorage.getItem(DEVICE_ID_KEY);
    if (!deviceId) {
      deviceId = crypto.randomUUID();
      localStorage.setItem(DEVICE_ID_KEY, deviceId);
    }
    return deviceId;
  }

  decodeToken(): JwtClaims | null {
    const token = this.getAccessToken();
    if (!token) return null;
    try {
      return jwtDecode<JwtClaims>(token);
    } catch {
      return null;
    }
  }

  isTokenExpired(): boolean {
    const claims = this.decodeToken();
    if (!claims) return true;
    return Date.now() >= claims.exp * 1000;
  }

  getRoleCode(): number | null {
    const claims = this.decodeToken();
    return claims?.role ?? null;
  }

  getPermissions(): number[] {
    const claims = this.decodeToken();
    return claims?.permissions ?? [];
  }

  getUserId(): string | null {
    const claims = this.decodeToken();
    return claims?.sub ?? null;
  }

  getEmail(): string | null {
    const claims = this.decodeToken();
    return claims?.email ?? null;
  }

  getTenantId(): string | null {
    const claims = this.decodeToken();
    return claims?.tenantId ?? null;
  }

  isSuperAdmin(): boolean {
    return this.getRoleCode() === ROLE_SUPER_ADMIN;
  }

  isAdmin(): boolean {
    return this.getRoleCode() === ROLE_ADMIN || this.isSuperAdmin();
  }

  setImpersonateTenant(tenantId: string | null): void {
    if (tenantId) {
      localStorage.setItem(IMPERSONATE_KEY, tenantId);
    } else {
      localStorage.removeItem(IMPERSONATE_KEY);
    }
  }

  getImpersonateTenant(): string | null {
    return localStorage.getItem(IMPERSONATE_KEY);
  }

  clearImpersonation(): void {
    localStorage.removeItem(IMPERSONATE_KEY);
  }

  hasPermission(permission: Permission | number): boolean {
    // During SA impersonation: check impersonation permissions
    if (this.isSuperAdmin() && this.getImpersonateTenant()) {
      if (this.isSAOwner()) return true;
      const impPerms = this.getImpersonationPermissions();
      if (impPerms.length === 0) return true; // no restrictions
      return impPerms.includes(permission);
    }
    if (this.isAdmin()) return true;
    return this.getPermissions().includes(permission);
  }

  hasAnyPermission(...permissions: (Permission | number)[]): boolean {
    if (this.isSuperAdmin() && this.getImpersonateTenant()) {
      return permissions.some(p => this.hasPermission(p));
    }
    if (this.isAdmin()) return true;
    const userPermissions = this.getPermissions();
    return permissions.some(p => userPermissions.includes(p));
  }

  isAuthenticated(): boolean {
    const token = this.getAccessToken();
    return !!token && !this.isTokenExpired();
  }

  // ─── Super Admin RBAC Methods ───

  getSARole(): number | null {
    const claims = this.decodeToken();
    return claims?.saRole ?? null;
  }

  isSAOwner(): boolean {
    const saRole = this.getSARole();
    return saRole === 0 || saRole === null || saRole === undefined;
  }

  isSAOperator(): boolean {
    return this.getSARole() === 1;
  }

  isSAViewer(): boolean {
    return this.getSARole() === 2;
  }

  getSAPermissions(): number[] {
    const claims = this.decodeToken();
    return claims?.saPermissions ?? [];
  }

  hasSAPermission(code: number): boolean {
    if (!this.isSuperAdmin()) return false;
    if (this.isSAOwner()) return true;
    return this.getSAPermissions().includes(code);
  }

  getAllTenantsAccess(): boolean {
    const claims = this.decodeToken();
    return claims?.allTenantsAccess ?? true;
  }

  getAssignedTenantIds(): string[] {
    const claims = this.decodeToken();
    return claims?.assignedTenantIds ?? [];
  }

  hasTenantAccess(tenantId: string): boolean {
    if (!this.isSuperAdmin()) return false;
    if (this.isSAOwner() || this.getAllTenantsAccess()) return true;
    return this.getAssignedTenantIds().includes(tenantId);
  }

  getImpersonationPermissions(): number[] {
    const claims = this.decodeToken();
    return claims?.impersonationPermissions ?? [];
  }
}
