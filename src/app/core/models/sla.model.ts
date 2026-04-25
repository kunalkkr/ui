// Phase 11 Session 7 — SLA policy + snapshot types.

export type SlaWindowType =
  | 'ROLLING_7_DAYS'
  | 'ROLLING_30_DAYS'
  | 'ROLLING_90_DAYS'
  | 'CALENDAR_MONTH'
  | 'CALENDAR_QUARTER';

export type SlaAlertBucket = 'NONE' | 'LOW_20' | 'CRITICAL_10' | 'BREACHED';

export interface SlaPolicy {
  oid?: string;
  monitoredServiceOid: string;
  targetPercent: number;
  windowType: SlaWindowType;
  alertAt20Percent?: boolean;
  alertAt10Percent?: boolean;
  alertOnBreach?: boolean;
  enabled?: boolean;
}

export interface SlaSnapshot {
  oid: string;
  slaPolicyId: string;
  computedAt: string;
  windowStart: string;
  windowEnd: string;
  windowSeconds: number;
  downtimeSeconds: number;
  actualUptimePercent: number;
  targetUptimePercent: number;
  errorBudgetSeconds: number;
  budgetRemainingSeconds: number;
  budgetRemainingFraction: number;
  bucket: SlaAlertBucket;
}

export interface SlaOverviewRow {
  policyOid: string;
  monitoredServiceOid: string;
  agentOid: string | null;
  serviceName: string;
  agentHostname: string | null;
  windowType: SlaWindowType;
  targetPercent: number;
  actualUptimePercent: number | null;
  budgetRemainingSeconds: number;
  budgetRemainingFraction: number | null;
  bucket: SlaAlertBucket;
}
