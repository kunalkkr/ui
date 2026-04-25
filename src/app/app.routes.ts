import { Routes } from '@angular/router';
import { authGuard, permissionGuard, cloudAccountGuard, superAdminGuard } from './core/auth/auth.guard';
import { licenseBootstrapGuard } from './core/license/license.guard';
import { Permission } from './core/models/enums.model';

export const routes: Routes = [
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then(m => m.AUTH_ROUTES),
  },
  {
    path: 'suspended',
    loadComponent: () => import('./features/suspended/suspended.component').then(m => m.SuspendedComponent),
  },
  {
    path: 'onboarding',
    canActivate: [authGuard],
    children: [
      {
        path: 'setup-cloud',
        loadComponent: () => import('./features/onboarding/setup-cloud/setup-cloud.component').then(m => m.SetupCloudComponent),
      },
      { path: '', redirectTo: 'setup-cloud', pathMatch: 'full' },
    ],
  },
  {
    path: '',
    canActivate: [authGuard, cloudAccountGuard, licenseBootstrapGuard],
    loadComponent: () => import('./layout/layout.component').then(m => m.LayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadChildren: () => import('./features/dashboard/dashboard.routes').then(m => m.DASHBOARD_ROUTES),
      },
      {
        path: 'cloud',
        canActivate: [permissionGuard],
        data: { permission: Permission.CLOUD_VIEW },
        loadChildren: () => import('./features/cloud/cloud.routes').then(m => m.CLOUD_ROUTES),
      },
      // PLANS — revenue section (top-level)
      {
        path: 'plans',
        loadChildren: () => import('./features/plans/plans.routes').then(m => m.PLANS_ROUTES),
      },
      // CONTACT — used as fallback for actions without a live backend endpoint (trial, upgrade, enterprise quote, compliance docs, billing questions)
      {
        path: 'contact',
        loadComponent: () => import('./features/contact/contact.component').then(m => m.ContactComponent),
      },
      {
        path: 'users',
        canActivate: [permissionGuard],
        data: { permission: Permission.USER_VIEW },
        loadChildren: () => import('./features/users/users.routes').then(m => m.USERS_ROUTES),
      },
      {
        path: 'billing',
        canActivate: [permissionGuard],
        data: { permission: Permission.BILLING_VIEW_SUMMARY },
        loadChildren: () => import('./features/billing/billing.routes').then(m => m.BILLING_ROUTES),
      },
      {
        path: 'security',
        canActivate: [permissionGuard],
        data: { permission: Permission.SECURITY_VIEW_FINDINGS },
        loadChildren: () => import('./features/security/security.routes').then(m => m.SECURITY_ROUTES),
      },
      {
        path: 'seo',
        canActivate: [permissionGuard],
        data: { permission: Permission.SEO_VIEW },
        loadChildren: () => import('./features/seo/seo.routes').then(m => m.SEO_ROUTES),
      },
      {
        path: 'agents',
        canActivate: [permissionGuard],
        data: { permission: Permission.AGENT_VIEW, licensed: true },
        loadChildren: () => import('./features/agents/agents.routes').then(m => m.AGENTS_ROUTES),
      },
      {
        path: 'alerts',
        canActivate: [permissionGuard],
        data: { permission: Permission.ALERT_VIEW },
        loadChildren: () => import('./features/alerts/alerts.routes').then(m => m.ALERTS_ROUTES),
      },
      {
        path: 'monitoring/services',
        canActivate: [permissionGuard],
        data: { permission: Permission.AGENT_VIEW, licensed: true },
        loadComponent: () =>
          import('./features/monitoring/services/all-services-page.component').then(
            (m) => m.AllServicesPageComponent,
          ),
      },
      {
        path: 'monitoring/heartbeats',
        canActivate: [permissionGuard],
        data: { permission: Permission.AGENT_VIEW, licensed: true },
        loadComponent: () =>
          import('./features/monitoring/heartbeats/heartbeats-page.component').then(
            (m) => m.HeartbeatsPageComponent,
          ),
      },
      {
        path: 'monitoring/incidents',
        canActivate: [permissionGuard],
        data: { permission: Permission.AGENT_VIEW, licensed: true },
        loadComponent: () =>
          import('./features/monitoring/incidents/incidents-page.component').then(
            (m) => m.IncidentsPageComponent,
          ),
      },
      {
        path: 'monitoring/incidents/:oid',
        canActivate: [permissionGuard],
        data: { permission: Permission.AGENT_VIEW, licensed: true },
        loadComponent: () =>
          import('./features/monitoring/incidents/incident-detail.component').then(
            (m) => m.IncidentDetailComponent,
          ),
      },
      {
        path: 'monitoring/oncall',
        canActivate: [permissionGuard],
        data: { permission: Permission.AGENT_VIEW, licensed: true },
        loadComponent: () =>
          import('./features/monitoring/oncall/oncall-page.component').then(
            (m) => m.OnCallPageComponent,
          ),
      },
      {
        path: 'settings/status-page',
        canActivate: [permissionGuard],
        data: { permission: Permission.AGENT_VIEW, licensed: true },
        loadComponent: () =>
          import('./features/settings/status-page/status-page-config.component').then(
            (m) => m.StatusPageConfigComponent,
          ),
      },
      {
        path: 'monitoring/cloud-monitors',
        canActivate: [permissionGuard],
        data: { permission: Permission.AGENT_VIEW, licensed: true },
        loadComponent: () =>
          import(
            './features/monitoring/cloud-monitors/cloud-monitors-page/cloud-monitors-page.component'
          ).then((m) => m.CloudMonitorsPageComponent),
      },
      {
        path: 'monitoring/cloud-monitors/:oid',
        canActivate: [permissionGuard],
        data: { permission: Permission.AGENT_VIEW, licensed: true },
        loadComponent: () =>
          import(
            './features/monitoring/cloud-monitors/cloud-monitor-detail/cloud-monitor-detail.component'
          ).then((m) => m.CloudMonitorDetailComponent),
      },
      {
        path: 'settings/cloud-credentials',
        canActivate: [permissionGuard],
        data: { permission: Permission.AGENT_VIEW, licensed: true },
        loadComponent: () =>
          import(
            './features/settings/cloud-credentials/cloud-credentials-page.component'
          ).then((m) => m.CloudCredentialsPageComponent),
      },
      {
        path: 'reports',
        canActivate: [permissionGuard],
        data: { permission: Permission.REPORT_VIEW },
        loadChildren: () => import('./features/reports/reports.routes').then(m => m.REPORTS_ROUTES),
      },
      {
        path: 'settings/license',
        canActivate: [permissionGuard],
        data: { permission: Permission.LICENSE_VIEW },
        loadComponent: () => import('./features/agents/license-dashboard/license-dashboard.component').then(m => m.LicenseDashboardComponent),
      },
      {
        path: 'settings/audit-logs',
        canActivate: [permissionGuard],
        data: { permission: Permission.AUDIT_VIEW },
        loadComponent: () => import('./features/agents/audit-log/audit-log.component').then(m => m.AuditLogComponent),
      },
      {
        path: 'settings/notifications',
        canActivate: [permissionGuard],
        data: { permission: Permission.NOTIFICATIONS_MANAGE },
        loadComponent: () => import('./features/agents/notification-preferences/notification-preferences.component').then(m => m.NotificationPreferencesComponent),
      },
      {
        path: 'settings/data-residency',
        canActivate: [permissionGuard],
        data: { permission: Permission.LICENSE_MANAGE },
        loadComponent: () => import('./features/agents/data-residency-settings/data-residency-settings.component').then(m => m.DataResidencySettingsComponent),
      },
    ],
  },
  {
    path: 'auth/superadmin/login',
    loadComponent: () =>
      import('./features/super-admin/login/super-admin-login.component').then(m => m.SuperAdminLoginComponent),
  },
  {
    path: 'superadmin',
    canActivate: [superAdminGuard],
    loadChildren: () =>
      import('./features/super-admin/super-admin.routes').then(m => m.SUPER_ADMIN_ROUTES),
  },
  { path: '**', redirectTo: 'dashboard' },
];
