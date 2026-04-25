import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ComposeProjectSummary } from '../models';

/**
 * Phase 11 Session 16 — Compose project aggregation client.
 */
@Injectable({ providedIn: 'root' })
export class ComposeProjectService {
  private readonly api = inject(ApiService);

  listByAgent(agentId: string): Observable<ComposeProjectSummary[]> {
    return this.api.get<ComposeProjectSummary[]>(`/agents/${agentId}/compose-projects`);
  }
}
