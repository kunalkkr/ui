import { Routes } from '@angular/router';

export const SEO_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./seo-overview/seo-overview.component').then(m => m.SeoOverviewComponent) },
];
