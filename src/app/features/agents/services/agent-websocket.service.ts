import { Injectable, inject, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { TokenService } from '../../../core/token/token.service';
import { AgentStatus, ComplianceEvent, ServiceStateChange } from '../../../core/models';

/**
 * Connects to the STOMP WebSocket endpoint for real-time updates.
 *
 * Active subscriptions (all tenant-scoped, enforced server-side by
 * WebSocketConfig's SUBSCRIBE channel interceptor):
 *   - /topic/agent-status/{tenantId}   → agentUpdate$
 *   - /topic/compliance/{tenantId}     → complianceEvent$  (V52 command completion broadcasts)
 *   - /topic/services/{tenantId}       → serviceStateChange$  (Phase 11 S03 service uptime flips)
 *
 * Uses dynamic import so the app works even if sockjs/stomp packages are not installed
 * (the feature gracefully degrades to polling).
 */
@Injectable({ providedIn: 'root' })
export class AgentWebSocketService implements OnDestroy {
  private readonly tokenService = inject(TokenService);
  private client: any;
  private subscription: any;
  private complianceSubscription: any;
  private servicesSubscription: any;
  private connected = false;
  private pendingSubscriptions: Array<() => void> = [];

  readonly agentUpdate$ = new Subject<AgentStatus>();
  readonly complianceEvent$ = new Subject<ComplianceEvent>();
  readonly serviceStateChange$ = new Subject<ServiceStateChange>();

  connect(): void {
    if (this.connected) return;

    try {
      this.initStomp();
    } catch {
      console.warn('WebSocket dependencies not available, falling back to polling');
    }
  }

  private async initStomp(): Promise<void> {
    const SockJS = (await import('sockjs-client' as any)).default;
    const { Client } = await import('@stomp/stompjs' as any);

    const wsUrl = environment.apiBaseUrl.replace('/api/v1', '/api/v1/ws');

    const token = this.tokenService.getAccessToken();

    this.client = new Client({
      webSocketFactory: () => new SockJS(wsUrl),
      connectHeaders: {
        Authorization: `Bearer ${token}`,
      },
      reconnectDelay: 5000,
      onConnect: () => {
        this.connected = true;
        const tenantId = this.tokenService.decodeToken()?.tenantId;
        if (!tenantId) return;

        // Agent status updates
        this.subscription = this.client.subscribe(
          `/topic/agent-status/${tenantId}`,
          (message: any) => {
            try {
              const update: AgentStatus = JSON.parse(message.body);
              this.agentUpdate$.next(update);
            } catch { /* ignore malformed messages */ }
          },
        );

        // Compliance command completion events (V52 broadcasts from
        // AgentCommandService.completeCommand for compliance-remediate/scan/rescan).
        this.complianceSubscription = this.client.subscribe(
          `/topic/compliance/${tenantId}`,
          (message: any) => {
            try {
              const event: ComplianceEvent = JSON.parse(message.body);
              this.complianceEvent$.next(event);
            } catch { /* ignore malformed messages */ }
          },
        );

        // Phase 11 Session 3 — service-uptime state flips broadcast from
        // ServiceStatusBroadcaster.broadcast. Payload shape:
        //   { type, agentId, monitoredServiceId, name, prevState, newState, occurredAt, latencyMs }
        this.servicesSubscription = this.client.subscribe(
          `/topic/services/${tenantId}`,
          (message: any) => {
            try {
              const event: ServiceStateChange = JSON.parse(message.body);
              this.serviceStateChange$.next(event);
            } catch { /* ignore malformed messages */ }
          },
        );

        // Process any subscriptions queued before connection was ready
        this.pendingSubscriptions.forEach(fn => fn());
        this.pendingSubscriptions = [];
      },
      onDisconnect: () => { this.connected = false; },
    });

    this.client.activate();
  }

  /**
   * Subscribe to NL results for a specific conversation.
   * Returns an Observable that emits the summary when the backend pushes it.
   */
  subscribeToNlResults(conversationId: string): Observable<{ summary: string; conversationId: string }> {
    const subject = new Subject<{ summary: string; conversationId: string }>();

    const doSubscribe = () => {
      const sub = this.client.subscribe(
        `/topic/nl-results/${conversationId}`,
        (message: any) => {
          try {
            const data = JSON.parse(message.body);
            subject.next(data);
            subject.complete();
            sub.unsubscribe();
          } catch { /* ignore malformed messages */ }
        },
      );
    };

    if (this.connected && this.client) {
      doSubscribe();
    } else {
      this.pendingSubscriptions.push(doSubscribe);
      this.connect();
    }

    return subject.asObservable();
  }

  disconnect(): void {
    this.subscription?.unsubscribe();
    this.complianceSubscription?.unsubscribe();
    this.servicesSubscription?.unsubscribe();
    this.client?.deactivate();
    this.connected = false;
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}
