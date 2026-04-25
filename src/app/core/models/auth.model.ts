export interface LoginRequest {
  email: string;
  password: string;
  deviceId?: string;
}

export interface RegisterRequest {
  companyName: string;
  email: string;
  password: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface LogoutRequest {
  refreshToken: string;
}

// Login, verify-email, verify-device, and refresh all return this same shape
export interface AuthResponse {
  accessToken: string | null;
  refreshToken: string | null;
  userId: string;
  tenantId: string;
  email: string;
  role: number;
  companyName: string;
  emailVerified: boolean;
  hasCloudAccounts: boolean;
  deviceVerificationRequired: boolean;
}

// Register returns this (no tokens until email is verified)
export interface RegisterResponse {
  email: string;
  message: string;
}

export interface VerifyEmailRequest {
  email: string;
  otp: string;
  deviceId?: string;
}

export interface VerifyDeviceRequest {
  email: string;
  otp: string;
  deviceId: string;
}

export interface ResendOtpRequest {
  email: string;
}

export interface JwtClaims {
  sub: string;
  tenantId?: string;     // undefined for super admin
  email: string;
  role: number;
  superAdmin?: boolean;  // true for super admin tokens
  permissions?: number[];
  cloudAccountIds?: string[];
  iat: number;
  exp: number;
  // SA RBAC claims
  saRole?: number;                      // 0=OWNER, 1=OPERATOR, 2=VIEWER
  saPermissions?: number[];             // SA permission codes (10101, 10201, etc.)
  allTenantsAccess?: boolean;           // true=all, false=restricted
  assignedTenantIds?: string[];         // only present when allTenantsAccess=false
  impersonationPermissions?: number[];  // tenant-level permission codes for "View as Tenant"
}
