import { Routes } from '@angular/router';
import { AlertRulesComponent } from './alert-rules/alert-rules.component';
import { AlertLogsComponent } from './alert-logs/alert-logs.component';

export const ALERTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./alerts-page.component').then(m => m.AlertsPageComponent),
  },
];
