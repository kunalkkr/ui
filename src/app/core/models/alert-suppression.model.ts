// Phase 11 Session 5 — maintenance windows & snoozes. Mirrors the
// backend AlertSuppressionDto record shapes.

export type SuppressionScope = 'SERVICE' | 'AGENT' | 'TENANT';

export type SuppressionReason =
  | 'MAINTENANCE'
  | 'SNOOZE'
  | 'DEPLOY'
  | 'INVESTIGATION'
  | 'OTHER';

export interface AlertSuppression {
  oid: string;
  scope: SuppressionScope;
  agentId?: string | null;
  serviceId?: string | null;
  reason: SuppressionReason;
  note?: string | null;
  startsAt: string;
  endsAt: string;
  recurrenceCron?: string | null;
  recurrenceDurationMin?: number | null;
  createdAt: string;
  cancelledAt?: string | null;
}

export interface CreateAlertSuppressionRequest {
  scope: SuppressionScope;
  agentId?: string;
  serviceId?: string;
  reason: SuppressionReason;
  note?: string;
  startsAt: string;
  endsAt: string;
  recurrenceCron?: string;
  recurrenceDurationMin?: number;
}
