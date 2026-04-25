// Phase 11 Session 10 — incident lifecycle types.

export type IncidentStatus =
  | 'INVESTIGATING'
  | 'IDENTIFIED'
  | 'MONITORING'
  | 'RESOLVED'
  | 'POSTMORTEM'
  | 'CLOSED';

export type IncidentSeverity = 'SEV1' | 'SEV2' | 'SEV3' | 'SEV4';

export interface ServiceIncident {
  oid: string;
  title: string;
  summary?: string | null;
  status: IncidentStatus;
  severity: IncidentSeverity;
  agentId?: string | null;
  triggeringServiceId?: string | null;
  openedAt: string;
  resolvedAt?: string | null;
  closedAt?: string | null;
  assignedTo?: string | null;
  llmPostmortemDraft?: string | null;
  llmPostmortemDraftedAt?: string | null;
  postmortemPublished: boolean;
  postmortemPublishedText?: string | null;
  postmortemPublic: boolean;
  createdAt: string;
}

export interface IncidentTimelineEntry {
  oid: string;
  incidentId: string;
  kind: string;
  authorKind: 'SYSTEM' | 'USER' | 'AGENT' | 'LLM';
  authorRef?: string | null;
  message: string;
  metadata?: Record<string, unknown> | null;
  occurredAt: string;
}
