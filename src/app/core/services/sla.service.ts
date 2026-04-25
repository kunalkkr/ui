import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  SlaOverviewRow,
  SlaPolicy,
  SlaSnapshot,
} from '../models';

/**
 * Phase 11 Session 7 — HTTP client for the SLA backend.
 */
@Injectable({ providedIn: 'root' })
export class SlaService {
  private readonly api = inject(ApiService);

  overview(): Observable<SlaOverviewRow[]> {
    return this.api.get<SlaOverviewRow[]>('/sla/overview');
  }

  getByService(serviceOid: string): Observable<SlaPolicy> {
    return this.api.get<SlaPolicy>(`/sla/policies/${serviceOid}`);
  }

  create(policy: SlaPolicy): Observable<SlaPolicy> {
    return this.api.post<SlaPolicy>('/sla/policies', policy);
  }

  update(policyOid: string, policy: SlaPolicy): Observable<SlaPolicy> {
    return this.api.put<SlaPolicy>(`/sla/policies/${policyOid}`, policy);
  }

  delete(policyOid: string): Observable<void> {
    return this.api.delete<void>(`/sla/policies/${policyOid}`);
  }

  latestSnapshot(policyOid: string): Observable<SlaSnapshot> {
    return this.api.get<SlaSnapshot>(`/sla/snapshots/${policyOid}/latest`);
  }

  trend(policyOid: string): Observable<SlaSnapshot[]> {
    return this.api.get<SlaSnapshot[]>(`/sla/snapshots/${policyOid}/trend`);
  }
}
