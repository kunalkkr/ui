export interface RoleInfo {
  code: number;
  name: string;
}

export interface ModuleInfo {
  code: number;
  name: string;
}

export interface PermissionItem {
  code: number;
  name: string;
}

export interface ModulePermissions {
  module: ModuleInfo;
  items: PermissionItem[];
}

export interface CloudAccountInfo {
  oid: string;
  providerCode: number;
  providerName: string;
  accountName: string;
}

export interface UserResponse {
  oid: string;
  email: string;
  role: RoleInfo;
  permissions: ModulePermissions[];
  cloudAccounts: CloudAccountInfo[];
  createdAt: string;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  role: number;
  modules?: number[];
  permissions?: number[];
  cloudAccountIds?: string[];
}

export interface UpdateUserRequest {
  role?: number;
  modules?: number[];
  permissions?: number[];
  cloudAccountIds?: string[];
}
