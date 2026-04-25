// Phase 11 Session 9 — on-call schedules + escalation policies + runs.

export type RotationType = 'WEEKLY' | 'DAILY' | 'CUSTOM';
export type EscalationStepType = 'SCHEDULE' | 'USER' | 'TEAM' | 'END';
export type EscalationRunStatus = 'RUNNING' | 'ACKNOWLEDGED' | 'EXHAUSTED' | 'CANCELLED';

export interface OnCallSchedule {
  oid?: string;
  name: string;
  description?: string | null;
  timezone: string;
  rotationType: RotationType;
  rotationStart: string;
  rotationMembers: string[];
  enabled?: boolean;
}

export interface EscalationStep {
  type: EscalationStepType;
  targetRef?: string;
  waitMinutes?: number;
}

export interface EscalationPolicy {
  oid?: string;
  name: string;
  description?: string | null;
  steps: EscalationStep[];
  enabled?: boolean;
}

export interface EscalationRun {
  oid: string;
  policyId: string;
  subjectType: string;
  subjectRef?: string | null;
  subjectLabel?: string | null;
  status: EscalationRunStatus;
  currentStep: number;
  nextAdvanceAt: string;
  acknowledgedBy?: string | null;
  acknowledgedAt?: string | null;
  createdAt: string;
}

export interface CurrentOnCall {
  scheduleOid: string;
  currentOnCallUserId: string;
  at: string;
}
