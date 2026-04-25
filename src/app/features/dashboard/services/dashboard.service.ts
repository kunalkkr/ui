import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { DashboardFilterResponse, DashboardSummary, CostAnalyticsResponse } from '../../../core/models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly api = inject(ApiService);

  getFilters(): Observable<DashboardFilterResponse> {
    return this.api.get<DashboardFilterResponse>('/dashboard/filters');
  }

  getSummary(params?: { cloudProvider?: string; accountId?: string }): Observable<DashboardSummary> {
    const queryParams: Record<string, string> = {};
    if (params?.cloudProvider) queryParams['cloudProvider'] = params.cloudProvider;
    if (params?.accountId) queryParams['accountId'] = params.accountId;
    return this.api.get<DashboardSummary>('/dashboard/summary', queryParams);
  }

  getCostAnalytics(params?: { cloudProvider?: string; accountId?: string }): Observable<CostAnalyticsResponse> {
    const queryParams: Record<string, string> = {};
    if (params?.cloudProvider) queryParams['cloudProvider'] = params.cloudProvider;
    if (params?.accountId) queryParams['accountId'] = params.accountId;
    return this.api.get<CostAnalyticsResponse>('/dashboard/cost-analytics', queryParams);
  }
}
