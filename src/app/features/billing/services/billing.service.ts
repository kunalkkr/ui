import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { PageResponse } from '../../../core/models';
import {
  BillingHistoryRecord, BillingDetailedRecord, BillingBreakdown,
  RegionCost, LinkedAccountCost, UsageSummary, BillingForecast,
} from '../../../core/models';

@Injectable({ providedIn: 'root' })
export class BillingService {
  private readonly api = inject(ApiService);

  getHistory(start: string, end: string, page: number, size: number): Observable<PageResponse<BillingHistoryRecord>> {
    return this.api.getPage<BillingHistoryRecord>('/billing/history', { page, size }, { start, end });
  }

  getDetailedHistory(start: string, end: string): Observable<BillingDetailedRecord[]> {
    return this.api.get<BillingDetailedRecord[]>('/billing/history/detailed', { start, end });
  }

  getBreakdown(start: string, end: string): Observable<BillingBreakdown[]> {
    return this.api.get<BillingBreakdown[]>('/billing/breakdown', { start, end });
  }

  getRegionBreakdown(start: string, end: string): Observable<RegionCost[]> {
    return this.api.get<RegionCost[]>('/billing/by-region', { start, end });
  }

  getLinkedAccountBreakdown(start: string, end: string): Observable<LinkedAccountCost[]> {
    return this.api.get<LinkedAccountCost[]>('/billing/by-account', { start, end });
  }

  getUsageSummary(start: string, end: string): Observable<UsageSummary[]> {
    return this.api.get<UsageSummary[]>('/billing/usage', { start, end });
  }

  getForecast(): Observable<BillingForecast> {
    return this.api.get<BillingForecast>('/billing/forecast');
  }
}
