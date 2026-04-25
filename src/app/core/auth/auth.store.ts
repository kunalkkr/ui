import { computed, inject } from '@angular/core';
import { signalStore, withState, withComputed, withMethods, patchState } from '@ngrx/signals';
import { Permission } from '../models/enums.model';
import { JwtClaims } from '../models';
import { TokenService } from '../token/token.service';

const ROLE_SUPER_ADMIN = 0;
const ROLE_ADMIN = 1;
const ROLE_LABELS: Record<number, string> = { 0: 'SUPER_ADMIN', 1: 'ADMIN', 2: 'SUB_ADMIN_FINANCE', 3: 'SUB_ADMIN_TECH' };

interface AuthState {
  claims: JwtClaims | null;
  isAuthenticated: boolean;
}

const initialState: AuthState = {
  claims: null,
  isAuthenticated: false,
};

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ claims }) => ({
    roleCode: computed(() => claims()?.role ?? null),
    role: computed(() => {
      const code = claims()?.role;
      return code != null ? (ROLE_LABELS[code] ?? `ROLE_${code}`) : null;
    }),
    userId: computed(() => claims()?.sub ?? null),
    tenantId: computed(() => claims()?.tenantId ?? null),
    email: computed(() => claims()?.email ?? null),
    permissions: computed(() => claims()?.permissions ?? []),
    isSuperAdmin: computed(() => claims()?.role === ROLE_SUPER_ADMIN),
    isAdmin: computed(() => claims()?.role === ROLE_ADMIN || claims()?.role === ROLE_SUPER_ADMIN),
    // SA RBAC computed signals
    saRole: computed(() => claims()?.saRole ?? null),
    saPermissions: computed(() => claims()?.saPermissions ?? []),
    isSuperAdminOwner: computed(() => {
      const sr = claims()?.saRole;
      return sr === 0 || sr === null || sr === undefined;
    }),
    allTenantsAccess: computed(() => claims()?.allTenantsAccess ?? true),
    assignedTenantIds: computed(() => claims()?.assignedTenantIds ?? []),
    impersonationPermissions: computed(() => claims()?.impersonationPermissions ?? []),
  })),
  withMethods((store) => {
    const tokenService = inject(TokenService);
    return {
      setClaims(claims: JwtClaims | null): void {
        patchState(store, { claims, isAuthenticated: !!claims });
      },
      clearAuth(): void {
        patchState(store, { claims: null, isAuthenticated: false });
      },
      hasPermission(permission: Permission | number): boolean {
        const role = store.claims()?.role;
        // During SA impersonation: check impersonation permissions
        if (role === ROLE_SUPER_ADMIN && tokenService.getImpersonateTenant()) {
          if (store.isSuperAdminOwner()) return true;
          const impPerms = store.impersonationPermissions();
          if (impPerms.length === 0) return true; // no restrictions
          return impPerms.includes(permission);
        }
        if (role === ROLE_ADMIN || role === ROLE_SUPER_ADMIN) return true;
        return store.claims()?.permissions?.includes(permission) ?? false;
      },
      hasAnyPermission(...permissions: (Permission | number)[]): boolean {
        const role = store.claims()?.role;
        if (role === ROLE_SUPER_ADMIN && tokenService.getImpersonateTenant()) {
          return permissions.some(p => this.hasPermission(p));
        }
        if (role === ROLE_ADMIN || role === ROLE_SUPER_ADMIN) return true;
        const userPerms = store.claims()?.permissions ?? [];
        return permissions.some(p => userPerms.includes(p));
      },
      hasSaPermission(code: number): boolean {
        if (store.isSuperAdminOwner()) return true;
        return store.saPermissions().includes(code);
      },
      hasTenantAccess(tenantId: string): boolean {
        if (store.isSuperAdminOwner() || store.allTenantsAccess()) return true;
        return store.assignedTenantIds().includes(tenantId);
      },
    };
  }),
);
