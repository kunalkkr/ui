import { Routes } from '@angular/router';
import { saPermissionGuard } from '../../core/auth/auth.guard';
import { SaPermission } from '../../core/models/enums.model';

export const SUPER_ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layout/super-admin-layout.component').then(m => m.SuperAdminLayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        canActivate: [saPermissionGuard],
        data: { saPermission: SaPermission.SA_DASHBOARD_VIEW },
        loadComponent: () =>
          import('./dashboard/super-admin-dashboard.component').then(m => m.SuperAdminDashboardComponent),
      },
      {
        path: 'tenants',
        canActivate: [saPermissionGuard],
        data: { saPermission: SaPermission.SA_TENANT_VIEW },
        loadComponent: () =>
          import('./tenants/tenant-list.component').then(m => m.TenantListComponent),
      },
      {
        path: 'tenants/:tenantId',
        canActivate: [saPermissionGuard],
        data: { saPermission: SaPermission.SA_TENANT_VIEW },
        loadComponent: () =>
          import('./tenants/tenant-detail.component').then(m => m.TenantDetailComponent),
      },
      {
        path: 'licenses',
        canActivate: [saPermissionGuard],
        data: { saPermission: SaPermission.SA_LICENSE_VIEW },
        loadComponent: () =>
          import('./licenses/license-management.component').then(m => m.LicenseManagementComponent),
      },
      {
        path: 'cost-analytics',
        canActivate: [saPermissionGuard],
        data: { saPermission: SaPermission.SA_COST_VIEW },
        loadComponent: () =>
          import('./cost-analytics/sa-cost-analytics.component').then(m => m.SaCostAnalyticsComponent),
      },
      {
        path: 'agents',
        canActivate: [saPermissionGuard],
        data: { saPermission: SaPermission.SA_AGENT_VIEW },
        loadComponent: () =>
          import('./agents/agent-fleet.component').then(m => m.AgentFleetComponent),
      },
      {
        path: 'announcements',
        canActivate: [saPermissionGuard],
        data: { saPermission: SaPermission.SA_ANNOUNCEMENT_VIEW },
        loadComponent: () =>
          import('./announcements/announcement-list.component').then(m => m.AnnouncementListComponent),
      },
      {
        path: 'audit-logs',
        canActivate: [saPermissionGuard],
        data: { saPermission: SaPermission.SA_AUDIT_VIEW },
        loadComponent: () =>
          import('./audit/super-admin-audit.component').then(m => m.SuperAdminAuditComponent),
      },
      {
        path: 'admins',
        canActivate: [saPermissionGuard],
        data: { saPermission: SaPermission.SA_ADMIN_VIEW },
        loadComponent: () =>
          import('./admins/admin-list.component').then(m => m.AdminListComponent),
      },
      {
        path: 'invoicing',
        canActivate: [saPermissionGuard],
        data: { saPermission: SaPermission.SA_INVOICE_VIEW },
        loadChildren: () =>
          import('./invoicing/invoicing.routes').then(m => m.INVOICING_ROUTES),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./profile/sa-profile.component').then(m => m.SaProfileComponent),
      },
    ],
  },
];
