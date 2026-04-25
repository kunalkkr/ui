import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  CreateHeartbeatMonitorRequest,
  HeartbeatMonitor,
} from '../models';

@Injectable({ providedIn: 'root' })
export class HeartbeatService {
  private readonly api = inject(ApiService);

  list(): Observable<HeartbeatMonitor[]> {
    return this.api.get<HeartbeatMonitor[]>('/heartbeats');
  }

  create(request: CreateHeartbeatMonitorRequest): Observable<HeartbeatMonitor> {
    return this.api.post<HeartbeatMonitor>('/heartbeats', request);
  }

  update(oid: string, request: CreateHeartbeatMonitorRequest): Observable<HeartbeatMonitor> {
    return this.api.put<HeartbeatMonitor>(`/heartbeats/${oid}`, request);
  }

  delete(oid: string): Observable<void> {
    return this.api.delete<void>(`/heartbeats/${oid}`);
  }

  pause(oid: string): Observable<HeartbeatMonitor> {
    return this.api.post<HeartbeatMonitor>(`/heartbeats/${oid}/pause`, {});
  }

  unpause(oid: string): Observable<HeartbeatMonitor> {
    return this.api.post<HeartbeatMonitor>(`/heartbeats/${oid}/unpause`, {});
  }
}
