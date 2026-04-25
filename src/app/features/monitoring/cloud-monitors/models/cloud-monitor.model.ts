/**
 * Phase 11 S17 — TS shapes mirroring the backend cloudmonitor DTOs.
 *
 * Keep every field name in sync with {@code CloudMonitorDto.java} and
 * {@code AdapterMetadata.java} on the backend — the HTTP transport
 * uses Jackson's case-sensitive default.
 */

export type CloudProviderFamily = 'AWS' | 'GCP' | 'AZURE';

export type CloudMonitorState =
  | 'UP'
  | 'DOWN'
  | 'DEGRADED'
  | 'UNKNOWN'
  | 'MAINTENANCE';

export interface CloudMonitor {
  oid: string;
  name: string;
  displayName?: string;
  provider: string;
  config: Record<string, unknown>;
  credentialsRef: string;
  delegatedAgentId?: string;
  pollIntervalSeconds: number;
  lastPolledAt?: string;
  nextPollAt?: string;
  lastState: CloudMonitorState;
  lastStateSince?: string;
  lastError?: string;
  lastLatencyMs?: number;
  alertThresholds: Array<Record<string, unknown>>;
  alertRecipients: string[];
  slaPolicyId?: string;
  isPublic: boolean;
  runbookUrl?: string;
  runbookMd?: string;
  tags: string[];
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateCloudMonitorRequest {
  name: string;
  displayName?: string;
  provider: string;
  config: Record<string, unknown>;
  credentialsRef: string;
  delegatedAgentId?: string;
  pollIntervalSeconds?: number;
  alertThresholds?: Array<Record<string, unknown>>;
  alertRecipients?: string[];
  isPublic?: boolean;
  runbookUrl?: string;
  runbookMd?: string;
  tags?: string[];
}

export interface CloudCredentials {
  oid: string;
  credentialsRef: string;
  displayName: string;
  providerFamily: CloudProviderFamily;
  valid: boolean;
  lastValidatedAt?: string;
  lastValidationError?: string;
  createdAt?: string;
}

export interface AddCredentialsRequest {
  credentialsRef: string;
  displayName: string;
  providerFamily: CloudProviderFamily;
  credentials: Record<string, string>;
}

export interface AdapterConfigField {
  name: string;
  label: string;
  type: 'string' | 'select' | 'boolean' | 'number';
  required: boolean;
  enumValues?: string[];
  helpText?: string;
}

export interface AdapterMetricDescriptor {
  label: string;
  unit: string;
  decimalPlaces?: number;
}

export interface AdapterMetadata {
  providerSlug: string;
  providerFamily: CloudProviderFamily;
  displayName: string;
  iconKey: string;
  configSchema: AdapterConfigField[];
  metricSchema: Record<string, AdapterMetricDescriptor>;
  supportsDiscovery: boolean;
}

export interface DiscoveredCloudTarget {
  nativeId: string;
  displayName: string;
  nativeStatus: string;
  config: Record<string, unknown>;
}
