// Phase 11 Session 3 + Session 6 — types for the agent detail "Services" tab.
//
// Field names mirror the backend MonitoredServiceResponse DTO exactly.
// Optional TLS fields are populated by S06 — they're undefined on
// non-HTTPS monitors and on agents that haven't been upgraded yet.

export type MonitoredServiceType = 'systemd' | 'tcp' | 'http' | 'pidfile' | 'docker';

export type MonitoredServiceState = 'UP' | 'DOWN' | 'DEGRADED' | 'UNKNOWN';

export interface MonitoredService {
  oid: string;
  name: string;
  type: MonitoredServiceType;
  target: string;
  timeoutMs: number;
  expectStatus?: number | null;
  lastState: MonitoredServiceState;
  lastStateSince?: string | null;
  lastCheckedAt?: string | null;
  lastLatencyMs?: number | null;
  alertRecipients: string[];
  enabled: boolean;
  uptime24h: number;

  // Phase 11 Session 6 — TLS cert expiry fields (http monitors only).
  tlsCertExpiresAt?: string | null;
  tlsCertIssuer?: string | null;
  tlsCertFingerprint?: string | null;
  tlsCertAlertsEnabled?: boolean;

  // Phase 11 Session 11 — public status page fields.
  isPublic?: boolean;
  displayName?: string | null;
  displayOrder?: number;

  // Phase 11 Session 14 — Docker context (preserved through adoption).
  dockerContainerId?: string | null;
  dockerImage?: string | null;
  dockerImageDigest?: string | null;
  dockerComposeProject?: string | null;
  dockerComposeService?: string | null;

  // Phase 11 Session 5 — runbook URL surfaced in alert emails + UI.
  runbookUrl?: string | null;

  // Phase 11 Session 4 — auto-recovery config.
  autoRecoverEnabled?: boolean;
  autoRecoverSystemdUnit?: string | null;
  autoRecoverAfterConsecutive?: number;
  autoRecoverMaxPerHour?: number;

  // Phase 11 Session 15 — last agent-reported event kind, used to
  // render the CRASH LOOP badge on service rows.
  lastEventKind?: string | null;
}

// Phase 11 Session 16 — aggregated view returned by
// GET /agents/{id}/compose-projects.
export interface ComposeProjectSummary {
  projectName: string;
  serviceCount: number;
  upCount: number;
  downCount: number;
  degradedCount: number;
  unknownCount: number;
  services: Array<{
    oid: string;
    name: string;
    composeService: string | null;
    state: string;
    dockerContainerId: string | null;
    dockerImage: string | null;
  }>;
}

export interface CreateMonitoredServiceRequest {
  name: string;
  type: MonitoredServiceType;
  target: string;
  timeoutMs?: number;
  expectStatus?: number;
  alertRecipients?: string[];

  // Phase 11 Session 5 — runbook URL
  runbookUrl?: string;

  // Phase 11 Session 4 — auto-recovery config
  autoRecoverEnabled?: boolean;
  autoRecoverSystemdUnit?: string;
  autoRecoverAfterConsecutive?: number;
  autoRecoverMaxPerHour?: number;
}

export interface ServiceStateChange {
  type: 'service-state-change';
  agentId: string;
  monitoredServiceId: string;
  name: string;
  prevState: MonitoredServiceState | string;
  newState: MonitoredServiceState | string;
  occurredAt: string;
  latencyMs: number;
}
