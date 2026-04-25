import { Routes } from '@angular/router';
import { saPermissionGuard } from '../../../core/auth/auth.guard';
import { SaPermission } from '../../../core/models/enums.model';

export const INVOICING_ROUTES: Routes = [
  {
    path: '',
    canActivate: [saPermissionGuard],
    data: { saPermission: SaPermission.SA_INVOICE_VIEW },
    loadComponent: () =>
      import('./pages/list/invoice-list.component').then(m => m.InvoiceListComponent),
  },
  {
    path: 'config',
    canActivate: [saPermissionGuard],
    data: { saPermission: SaPermission.SA_BILLING_CONFIG_VIEW },
    loadComponent: () =>
      import('./pages/config/billing-config.component').then(m => m.BillingConfigComponent),
  },
  {
    path: ':id',
    canActivate: [saPermissionGuard],
    data: { saPermission: SaPermission.SA_INVOICE_VIEW },
    loadComponent: () =>
      import('./pages/detail/invoice-detail.component').then(m => m.InvoiceDetailComponent),
  },
];
