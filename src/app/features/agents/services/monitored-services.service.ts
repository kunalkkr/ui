import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import {
  CreateMonitoredServiceRequest,
  MonitoredService,
  ServiceStateChange,
} from '../../../core/models';
import { AgentWebSocketService } from './agent-websocket.service';

/**
 * Phase 11 Session 3 — data layer for the agent detail "Services" tab.
 *
 * Wraps the backend CRUD endpoints under {@code /agent/{agentId}/services}
 * and re-exposes the STOMP service-state-change stream from
 * {@link AgentWebSocketService}. The consumer component filters by
 * agentId client-side.
 */
@Injectable({ providedIn: 'root' })
export class MonitoredServicesService {
  private readonly api = inject(ApiService);
  private readonly ws = inject(AgentWebSocketService);

  /** All services for one agent. */
  list(agentId: string): Observable<MonitoredService[]> {
    return this.api.get<MonitoredService[]>(`/agent/${agentId}/services`);
  }

  /** All services across all agents for the tenant. */
  listAll(): Observable<MonitoredService[]> {
    return this.api.get<MonitoredService[]>('/agent/services');
  }

  create(
    agentId: string,
    request: CreateMonitoredServiceRequest,
  ): Observable<MonitoredService> {
    return this.api.post<MonitoredService>(`/agent/${agentId}/services`, request);
  }

  update(
    agentId: string,
    serviceId: string,
    request: CreateMonitoredServiceRequest,
  ): Observable<MonitoredService> {
    return this.api.put<MonitoredService>(
      `/agent/${agentId}/services/${serviceId}`,
      request,
    );
  }

  delete(agentId: string, serviceId: string): Observable<void> {
    return this.api.delete<void>(`/agent/${agentId}/services/${serviceId}`);
  }

  /**
   * Live state-change stream from the STOMP broker
   * ({@code /topic/services/{tenantId}}). Unfiltered — consumers are
   * expected to filter by agentId.
   */
  liveStateChanges(): Observable<ServiceStateChange> {
    this.ws.connect();
    return this.ws.serviceStateChange$.asObservable();
  }
}
