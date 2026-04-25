export interface SuperAdminLoginRequest {
  email: string;
  password: string;
  totpCode?: string;
}

export interface SuperAdminLoginResponse {
  accessToken: string | null;
  refreshToken: string | null;
  adminId: string;
  email: string;
  name: string;
  role: number;
  saRole: number;
  mfaRequired: boolean;
}

// ─── SA Admin Management ───
export interface SuperAdminUser {
  oid: string;
  email: string;
  name: string;
  role: { code: number; name: string };
  permissions: { module: { code: number; name: string }; items: { code: number; name: string }[] }[];
  allTenantsAccess: boolean;
  assignedTenants: { oid: string; companyName: string }[];
  impersonationPermissions: { module: { code: number; name: string }; items: { code: number; name: string }[] }[];
  mfaEnabled: boolean;
  active: boolean;
  lastLoginAt: string;
  createdAt: string;
}

export interface CreateSuperAdminRequest {
  email: string;
  password: string;
  name: string;
  role: number;
  modules?: number[];
  permissions?: number[];
  allTenantsAccess?: boolean;
  assignedTenantIds?: string[];
  impersonationModules?: number[];
  impersonationPermissions?: number[];
}

export interface UpdateSuperAdminRequest {
  role?: number;
  modules?: number[];
  permissions?: number[];
  allTenantsAccess?: boolean;
  assignedTenantIds?: string[];
  impersonationModules?: number[];
  impersonationPermissions?: number[];
}

export interface TenantSummary {
  oid: string;
  companyName: string;
  subscriptionPlan: string;
  isSuspended: boolean;
  userCount: number;
  agentCount: number;
  onlineAgentCount: number;
  licenseStatus: string;
  createdAt: string;
}

export interface TenantDetail {
  oid: string;
  companyName: string;
  subscriptionPlan: string;
  isSuspended: boolean;
  suspendedAt: string | null;
  userCount: number;
  agentCount: number;
  onlineAgentCount: number;
  licenseKey: string | null;
  licensePlan: string | null;
  licenseStatus: string;
  maxSeats: number;
  usedSeats: number;
  allowedRegions: string[];
  enforceDataResidency: boolean;
  hasSmtpConfig: boolean;
  createdAt: string;
}

export interface PlatformDashboard {
  totalTenants: number;
  activeTenants: number;
  suspendedTenants: number;
  totalUsers: number;
  totalAgents: number;
  onlineAgents: number;
  offlineAgents: number;
  degradedAgents: number;
  totalLicenses: number;
  activeLicenses: number;
  totalSeatsUsed: number;
  totalSeatsAvailable: number;
  totalCloudAccounts: number;
}

export interface Announcement {
  oid: string;
  title: string;
  body: string;
  severity: string;
  active: boolean;
  startsAt: string;
  endsAt: string | null;
  createdAt: string;
}

export interface SuperAdminAuditLog {
  oid: string;
  adminId: string;
  adminEmail: string;
  action: string;
  targetTenantId: string | null;
  targetEntity: string | null;
  targetId: string | null;
  details: Record<string, unknown> | null;
  ipAddress: string;
  createdAt: string;
}
