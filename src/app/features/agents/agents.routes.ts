import { Routes } from '@angular/router';

export const AGENTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./agent-list/agent-list.component').then(m => m.AgentListComponent),
  },
  {
    path: 'anomalies',
    loadComponent: () =>
      import('./anomaly-list/anomaly-list.component').then(m => m.AnomalyListComponent),
  },
  {
    path: 'incidents',
    loadComponent: () =>
      import('./incident-list/incident-list.component').then(m => m.IncidentListComponent),
  },
  {
    path: 'compliance',
    loadComponent: () =>
      import('./compliance-dashboard/compliance-dashboard.component').then(m => m.ComplianceDashboardComponent),
  },
  {
    path: ':agentId',
    loadComponent: () =>
      import('./agent-detail/agent-detail.component').then(m => m.AgentDetailComponent),
  },
];
