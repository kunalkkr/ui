// Phase 11 Session 5.5 — shape of a staged discovered-process row.

export type DiscoveredClassification = 'KNOWN' | 'UNKNOWN' | 'NOISY';

export interface DiscoveredService {
  oid: string;
  agentId: string;
  pid: number;
  binaryPath?: string | null;
  cmdline?: string | null;
  systemdUnit?: string | null;
  listeningPorts?: Record<string, unknown> | null;
  cgroupPath?: string | null;
  rssBytes?: number | null;
  uptimeSec?: number | null;
  runAsUser?: string | null;
  classification: DiscoveredClassification;
  confidence?: number | null;
  suggestedTemplate?: Record<string, unknown> | null;
  adoptedServiceId?: string | null;
  suppressed: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
}
