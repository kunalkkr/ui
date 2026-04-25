import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { IncidentStatus, IncidentTimelineEntry, ServiceIncident } from '../models';

@Injectable({ providedIn: 'root' })
export class IncidentService {
  private readonly api = inject(ApiService);

  list(): Observable<ServiceIncident[]> {
    return this.api.get<ServiceIncident[]>('/incidents');
  }

  get(oid: string): Observable<ServiceIncident> {
    return this.api.get<ServiceIncident>(`/incidents/${oid}`);
  }

  timeline(oid: string): Observable<IncidentTimelineEntry[]> {
    return this.api.get<IncidentTimelineEntry[]>(`/incidents/${oid}/timeline`);
  }

  transition(oid: string, status: IncidentStatus, comment?: string): Observable<ServiceIncident> {
    return this.api.post<ServiceIncident>(`/incidents/${oid}/transition`, { status, comment });
  }

  addComment(oid: string, message: string): Observable<IncidentTimelineEntry> {
    return this.api.post<IncidentTimelineEntry>(`/incidents/${oid}/comments`, { message });
  }

  /** Phase 11 S10 — edit/publish the LLM-drafted postmortem. */
  editPostmortem(
    oid: string,
    payload: { text?: string; publish?: boolean; publicFlag?: boolean },
  ): Observable<ServiceIncident> {
    return this.api.put<ServiceIncident>(`/incidents/${oid}/postmortem`, payload);
  }
}
