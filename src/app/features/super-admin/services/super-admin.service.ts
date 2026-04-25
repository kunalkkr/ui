import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { PageRequest, PageResponse } from '../../../core/models';
import {
  PlatformDashboard,
  TenantSummary,
  TenantDetail,
  Announcement,
  SuperAdminAuditLog,
  SuperAdminUser,
  CreateSuperAdminRequest,
  UpdateSuperAdminRequest,
} from '../../../core/models/super-admin.model';
import { LicenseResponse, LicenseSeatResponse, LicenseCreateRequest, LicenseRenewRequest } from '../../../core/models/agent.model';
import { TenantDiscountResponse, TenantDiscountRequest } from '../../../core/models/billing.model';
import { UserResponse } from '../../../core/models/user.model';
import { CostAnalyticsResponse } from '../../../core/models/cost-analytics.model';
import { DashboardFilterResponse } from '../../../core/models/dashboard.model';

@Injectable({ providedIn: 'root' })
export class SuperAdminService {
  private readonly api = inject(ApiService);

  // ─── Dashboard ─────────────────────────────────────
  getDashboard(): Observable<PlatformDashboard> {
    return this.api.get('/superadmin/dashboard/overview');
  }

  // ─── Tenants ───────────────────────────────────────
  getTenants(page: PageRequest, search?: string): Observable<PageResponse<TenantSummary>> {
    return this.api.getPage('/superadmin/tenants', page, search ? { search } : {});
  }

  getTenant(tenantId: string): Observable<TenantDetail> {
    return this.api.get(`/superadmin/tenants/${tenantId}`);
  }

  updateTenant(tenantId: string, body: Partial<TenantDetail>): Observable<TenantDetail> {
    return this.api.put(`/superadmin/tenants/${tenantId}`, body);
  }

  suspendTenant(tenantId: string): Observable<void> {
    return this.api.post(`/superadmin/tenants/${tenantId}/suspend`, {});
  }

  reactivateTenant(tenantId: string): Observable<void> {
    return this.api.post(`/superadmin/tenants/${tenantId}/reactivate`, {});
  }

  // ─── Users (cross-tenant) ─────────────────────────
  getTenantUsers(tenantId: string, page: PageRequest): Observable<PageResponse<UserResponse>> {
    return this.api.getPage(`/superadmin/tenants/${tenantId}/users`, page);
  }

  createTenantUser(tenantId: string, body: unknown): Observable<UserResponse> {
    return this.api.post(`/superadmin/tenants/${tenantId}/users`, body);
  }

  updateTenantUser(tenantId: string, userId: string, body: unknown): Observable<UserResponse> {
    return this.api.put(`/superadmin/tenants/${tenantId}/users/${userId}`, body);
  }

  deleteTenantUser(tenantId: string, userId: string): Observable<void> {
    return this.api.delete(`/superadmin/tenants/${tenantId}/users/${userId}`);
  }

  // ─── Licenses ──────────────────────────────────────
  getLicenses(): Observable<LicenseResponse[]> {
    return this.api.get('/superadmin/licenses');
  }

  createLicense(body: LicenseCreateRequest): Observable<LicenseResponse> {
    return this.api.post('/superadmin/licenses', body);
  }

  renewLicense(licenseId: string, body: LicenseRenewRequest): Observable<LicenseResponse> {
    return this.api.post(`/superadmin/licenses/${licenseId}/renew`, body);
  }

  updateLicense(licenseId: string, body: Record<string, unknown>): Observable<LicenseResponse> {
    return this.api.put(`/superadmin/licenses/${licenseId}`, body);
  }

  revokeLicense(licenseId: string): Observable<void> {
    return this.api.post(`/superadmin/licenses/${licenseId}/revoke`, {});
  }

  suspendLicense(licenseId: string): Observable<void> {
    return this.api.post(`/superadmin/licenses/${licenseId}/suspend`, {});
  }

  reactivateLicense(licenseId: string): Observable<void> {
    return this.api.post(`/superadmin/licenses/${licenseId}/reactivate`, {});
  }

  getLicenseSeats(licenseId: string): Observable<LicenseSeatResponse[]> {
    return this.api.get(`/superadmin/licenses/${licenseId}/seats`);
  }

  releaseSeat(seatId: string): Observable<void> {
    return this.api.delete(`/superadmin/licenses/seats/${seatId}`);
  }

  // ─── Agents (fleet) ────────────────────────────────
  getAgents(page: PageRequest, tenantId?: string): Observable<PageResponse<unknown>> {
    const params: Record<string, string> = {};
    if (tenantId) params['tenantId'] = tenantId;
    return this.api.getPage('/superadmin/agents', page, params);
  }

  // ─── Announcements ────────────────────────────────
  getAnnouncements(): Observable<Announcement[]> {
    return this.api.get('/superadmin/announcements');
  }

  createAnnouncement(body: Partial<Announcement>): Observable<Announcement> {
    return this.api.post('/superadmin/announcements', body);
  }

  deleteAnnouncement(id: string): Observable<void> {
    return this.api.delete(`/superadmin/announcements/${id}`);
  }

  // ─── Cost Analytics ─────────────────────────────────
  getCostTenants(): Observable<{ oid: string; companyName: string }[]> {
    return this.api.get('/superadmin/cost-analytics/tenants');
  }

  getCostFilters(tenantId?: string): Observable<DashboardFilterResponse> {
    const params: Record<string, string> = {};
    if (tenantId) params['tenantId'] = tenantId;
    return this.api.get('/superadmin/cost-analytics/filters', params);
  }

  getCostAnalytics(tenantId?: string, cloudProvider?: string, accountId?: string): Observable<CostAnalyticsResponse> {
    const params: Record<string, string> = {};
    if (tenantId) params['tenantId'] = tenantId;
    if (accountId) params['accountId'] = accountId;
    else if (cloudProvider) params['cloudProvider'] = cloudProvider;
    return this.api.get('/superadmin/cost-analytics', params);
  }

  // ─── Audit Logs ────────────────────────────────────
  getAuditLogs(page: PageRequest, tenantId?: string, action?: string): Observable<PageResponse<SuperAdminAuditLog>> {
    const params: Record<string, string> = {};
    if (tenantId) params['tenantId'] = tenantId;
    if (action) params['action'] = action;
    return this.api.getPage('/superadmin/audit-logs', page, params);
  }

  // ─── Tenant Discounts ──────────────────────────────
  getCurrentDiscount(tenantId: string): Observable<TenantDiscountResponse> {
    return this.api.get(`/superadmin/tenants/${tenantId}/discount`);
  }

  getDiscountHistory(tenantId: string): Observable<TenantDiscountResponse[]> {
    return this.api.get(`/superadmin/tenants/${tenantId}/discount/history`);
  }

  createDiscount(tenantId: string, body: TenantDiscountRequest): Observable<TenantDiscountResponse> {
    return this.api.post(`/superadmin/tenants/${tenantId}/discount`, body);
  }

  deleteDiscount(tenantId: string, discountId: string): Observable<void> {
    return this.api.delete(`/superadmin/tenants/${tenantId}/discount/${discountId}`);
  }

  // ─── Admin Management ─────────────────────────────
  listAdmins(page: PageRequest): Observable<PageResponse<SuperAdminUser>> {
    return this.api.getPage('/superadmin/admins', page);
  }

  getAdmin(id: string): Observable<SuperAdminUser> {
    return this.api.get(`/superadmin/admins/${id}`);
  }

  createAdmin(body: CreateSuperAdminRequest): Observable<SuperAdminUser> {
    return this.api.post('/superadmin/admins', body);
  }

  updateAdmin(id: string, body: UpdateSuperAdminRequest): Observable<SuperAdminUser> {
    return this.api.put(`/superadmin/admins/${id}`, body);
  }

  deactivateAdmin(id: string): Observable<void> {
    return this.api.delete(`/superadmin/admins/${id}`);
  }

  getAdminModules(): Observable<{ module: { code: number; name: string }; items: { code: number; name: string }[] }[]> {
    return this.api.get('/superadmin/admins/modules');
  }

  // ─── Profile ──────────────────────────────────────
  getProfile(): Observable<any> {
    return this.api.get('/superadmin/me');
  }

  updateProfile(body: { name: string }): Observable<void> {
    return this.api.put('/superadmin/me', body);
  }

  changePassword(body: { currentPassword: string; newPassword: string }): Observable<void> {
    return this.api.put('/superadmin/me/password', body);
  }

  getLoginHistory(page: PageRequest): Observable<PageResponse<Record<string, unknown>>> {
    return this.api.getPage('/superadmin/me/login-history', page);
  }

  // ─── MFA (moved out of sa-profile.component direct api calls) ──
  setupMfa(): Observable<{ qrCodeUri: string; secret: string }> {
    return this.api.post('/superadmin/me/mfa/setup', {});
  }

  verifyMfa(code: string): Observable<void> {
    return this.api.post('/superadmin/me/mfa/verify', { code });
  }

  disableMfa(code: string): Observable<void> {
    return this.api.post('/superadmin/me/mfa/disable', { code });
  }

  // ─── Impersonation ────────────────────────────────
  endImpersonation(): Observable<void> {
    return this.api.post('/superadmin/impersonation/exit', {});
  }
}
