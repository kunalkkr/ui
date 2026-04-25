import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  CurrentOnCall,
  EscalationPolicy,
  EscalationRun,
  OnCallSchedule,
} from '../models';

/**
 * Phase 11 Session 9 — HTTP client for on-call schedules + escalation
 * policies + in-flight runs.
 */
@Injectable({ providedIn: 'root' })
export class OnCallService {
  private readonly api = inject(ApiService);

  // ----- Schedules -----
  listSchedules(): Observable<OnCallSchedule[]> {
    return this.api.get<OnCallSchedule[]>('/oncall/schedules');
  }

  createSchedule(req: OnCallSchedule): Observable<OnCallSchedule> {
    return this.api.post<OnCallSchedule>('/oncall/schedules', req);
  }

  updateSchedule(oid: string, req: OnCallSchedule): Observable<OnCallSchedule> {
    return this.api.put<OnCallSchedule>(`/oncall/schedules/${oid}`, req);
  }

  deleteSchedule(oid: string): Observable<void> {
    return this.api.delete<void>(`/oncall/schedules/${oid}`);
  }

  currentOnCall(oid: string): Observable<CurrentOnCall> {
    return this.api.get<CurrentOnCall>(`/oncall/schedules/${oid}/current`);
  }

  // ----- Escalation policies -----
  listPolicies(): Observable<EscalationPolicy[]> {
    return this.api.get<EscalationPolicy[]>('/oncall/policies');
  }

  createPolicy(req: EscalationPolicy): Observable<EscalationPolicy> {
    return this.api.post<EscalationPolicy>('/oncall/policies', req);
  }

  updatePolicy(oid: string, req: EscalationPolicy): Observable<EscalationPolicy> {
    return this.api.put<EscalationPolicy>(`/oncall/policies/${oid}`, req);
  }

  deletePolicy(oid: string): Observable<void> {
    return this.api.delete<void>(`/oncall/policies/${oid}`);
  }

  // ----- Active runs -----
  listRuns(): Observable<EscalationRun[]> {
    return this.api.get<EscalationRun[]>('/oncall/runs');
  }

  acknowledgeRun(oid: string): Observable<EscalationRun> {
    return this.api.post<EscalationRun>(`/oncall/runs/${oid}/ack`, {});
  }
}
