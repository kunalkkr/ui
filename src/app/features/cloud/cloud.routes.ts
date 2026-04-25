import { Routes } from '@angular/router';

export const CLOUD_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./cloud-list/cloud-list.component').then(m => m.CloudListComponent) },
];
