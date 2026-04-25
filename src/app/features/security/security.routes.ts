import { Routes } from '@angular/router';

export const SECURITY_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./security-overview/security-overview.component').then(m => m.SecurityOverviewComponent) },
];
