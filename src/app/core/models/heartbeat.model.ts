// Phase 11 Session 8 — heartbeat / dead-man's-switch monitor types.

export type HeartbeatState = 'UP' | 'DOWN' | 'PAUSED' | 'UNKNOWN';

export interface HeartbeatMonitor {
  oid: string;
  name: string;
  description?: string | null;
  pingToken: string;
  pingUrl: string;
  periodSeconds: number;
  graceSeconds: number;
  agentId?: string | null;
  serviceName?: string | null;
  state: HeartbeatState;
  consecutiveMisses: number;
  lastPingAt?: string | null;
  lastPingIp?: string | null;
  alertRecipients: string[];
  enabled: boolean;
  createdAt: string;
}

export interface CreateHeartbeatMonitorRequest {
  name: string;
  description?: string;
  periodSeconds: number;
  graceSeconds?: number;
  agentId?: string;
  serviceName?: string;
  alertRecipients?: string[];
}
