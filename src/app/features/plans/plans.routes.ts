import { Routes } from '@angular/router';

export const PLANS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./plans-layout.component').then(m => m.PlansLayoutComponent),
    children: [
      { path: '', redirectTo: 'my-plan', pathMatch: 'full' },
      { path: 'my-plan', loadComponent: () => import('./my-plan/my-plan.component').then(m => m.MyPlanComponent) },
      { path: 'compare', loadComponent: () => import('./compare/compare.component').then(m => m.CompareComponent) },
      { path: 'invoices', loadComponent: () => import('./invoices/invoices.component').then(m => m.InvoicesComponent) },
    ],
  },
];
