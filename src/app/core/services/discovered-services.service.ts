import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { DiscoveredService } from '../models';

/**
 * Phase 11 Session 5.5 — HTTP client for the discovered-services panel.
 */
@Injectable({ providedIn: 'root' })
export class DiscoveredServicesService {
  private readonly api = inject(ApiService);

  listByAgent(agentId: string): Observable<DiscoveredService[]> {
    return this.api.get<DiscoveredService[]>(`/agents/${agentId}/discovered-services`);
  }

  dismiss(id: string): Observable<DiscoveredService> {
    return this.api.delete<DiscoveredService>(`/agents/discovered-services/${id}`);
  }

  adopt(id: string): Observable<Record<string, unknown>> {
    return this.api.post<Record<string, unknown>>(`/agents/discovered-services/${id}/adopt`, {});
  }
}
