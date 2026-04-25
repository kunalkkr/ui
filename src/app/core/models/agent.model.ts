// ======================== RESPONSE MODELS ========================

export type AgentStatusType = 'ONLINE' | 'OFFLINE' | 'DEGRADED' | 'UNRESPONSIVE';

// Phase 11 Session 13 — where the agent is running.
export type AgentRuntimeMode =
  | 'VM'
  | 'DOCKER'
  | 'K8S_NODE'
  | 'K8S_CLUSTER'
  | 'ECS_TASK'
  | 'LAMBDA';

export interface AgentStatus {
  oid: string;
  label: string;
  hostname: string;
  ipAddress: string;
  osType: string;
  status: AgentStatusType;
  lastHeartbeat: string;
  lastHeartbeatAgo: string;
  accountId: string | null;
  pendingPatches: number;
  rootLoginEnabled: boolean;
  ntpSynchronized: boolean;
  registeredAt: string;
  environment: string;
  role: string;
  agentVersion: string | null;
  outdated: boolean;
  healthScore: number;

  // Phase 11 Session 13 — runtime mode fields
  runtimeMode?: AgentRuntimeMode | null;
  runtimeDetectedReasons?: string[] | null;
  k8sNodeName?: string | null;
  k8sClusterName?: string | null;
  ecsTaskArn?: string | null;

  // Phase 11 Session 14 — true when the agent could see /var/run/docker.sock
  dockerSocketAvailable?: boolean | null;
}

export interface AgentPageResponse {
  agents: AgentStatus[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

export interface AgentCommandPageResponse {
  commands: AgentCommandResponse[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

export interface AgentRegisterResponse {
  agentId: string;
  apiKey: string;
  label: string;
  installCommand: string;
}

export interface AgentMetric {
  time: string;
  cpuPercent: number;
  ramPercent: number;
  latencyMs: number;
  diskReadKbps: number;
  diskWriteKbps: number;
  ioWaitPercent: number;
  diskUsagePercent: number;
}

export interface AgentMetricSummary {
  currentCpu: number;
  currentRam: number;
  currentLatency: number;
  avgCpu24h: number;
  maxCpu24h: number;
  avgRam24h: number;
  maxRam24h: number;
  totalDataPoints: number;
  recentMetrics: AgentMetric[];
}

export interface AgentMetricBucket {
  bucket: string;
  avgCpu: number;
  maxCpu: number;
  avgRam: number;
  maxRam: number;
  avgLatency: number;
  maxLatency: number;
  sampleCount: number;
}

export interface AgentCommandResponse {
  oid: string;
  agentId: string;
  commandType: string;
  payload: string | null;
  status: 'PENDING' | 'SENT' | 'ACKNOWLEDGED' | 'COMPLETED' | 'FAILED';
  result: string | null;
  signature: string | null;
  issuedAt: string;
  acknowledgedAt: string | null;
  completedAt: string | null;
  conversationId: string | null;
}

// ======================== ANOMALY MODELS ========================

export interface AgentAnomalyResponse {
  oid: string;
  agentId: string;
  agentLabel: string;
  hostname: string;
  metricType: string;
  baselineAvg: number;
  observedValue: number;
  zScore: number;
  severity: string;
  resolved: boolean;
  detectedAt: string;
  resolvedAt: string | null;
}

// ======================== LICENSE MODELS ========================

export type LicenseStatusType = 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'SUSPENDED' | 'SUPERSEDED';

export interface LicenseResponse {
  oid: string;
  licenseKey: string;
  plan: string;
  maxSeats: number;
  usedSeats: number;
  availableSeats: number;
  status: LicenseStatusType;
  issuedAt: string;
  expiresAt: string;
  daysUntilExpiry: number;
  tenantId: string;
  tenantName: string;
}

export interface LicenseSeatResponse {
  oid: string;
  agentId: string;
  agentLabel: string;
  hostname: string;
  ipAddress: string;
  hardwareFingerprint: string;
  claimedAt: string;
  lastHeartbeatAt: string;
  active: boolean;
}

export interface LicenseActivateRequest {
  licenseKey: string;
}

export interface LicenseCreateRequest {
  tenantId: string;
  plan: string;
  maxSeats: number;
  expiresAt: string;
  notes?: string;
}

export interface LicenseRenewRequest {
  newExpiresAt: string;
  notes?: string;
}

// ======================== EVIDENCE MODELS ========================

export interface EvidenceResponse {
  oid: string;
  agentId: string;
  evidenceType: string;
  scanCategory: string | null;
  fileSize: number | null;
  contentType: string | null;
  description: string | null;
  capturedAt: string;
}

// ======================== COMPLIANCE MODELS ========================

export interface ComplianceGaugeResponse {
  framework: string;
  averageScore: number;
  grade: string;
  totalAgentsScanned: number;
}

export interface ComplianceScoreResponse {
  oid: string;
  agentId: string;
  agentLabel: string;
  hostname: string;
  framework: string;
  totalChecks: number;
  passedChecks: number;
  failedChecks: number;
  scorePercent: number;
  grade: string;
  scannedAt: string;
  // V48 severity breakdown — 0 for pre-V49 scans
  criticalFailed: number;
  highFailed: number;
  mediumFailed: number;
  lowFailed: number;
}

/** Per-check result row, returned by GET /agent/{id}/compliance/{scoreId}/checks (V49). */
export interface CheckResultResponse {
  oid: string;
  checkId: string;
  checkName: string;
  status: 'PASS' | 'FAIL' | 'WARN' | 'ERROR' | 'SKIP';
  severity: 'critical' | 'high' | 'medium' | 'low';
  detail: string | null;
  remediation: string | null;
  evidence: string | null;
  durationMs: number;
}

/** One point on the compliance trend line chart (GET /agent/{id}/compliance/trend). */
export interface ComplianceTrendPoint {
  scannedAt: string;
  scorePercent: number;
  grade: string;
}

/** Metadata for the remediation confirm dialog (GET /agent/{id}/compliance/checks/{checkId}/remediation). */
export interface RemediationInfo {
  checkId: string;
  checkName: string;
  autoFixAvailable: boolean;
  actionId: string | null;
  /** low | medium | high | manual (manual = no auto-fix available). */
  risk: string;
  description: string;
  warnings: string[];
  manualSteps: string[];
}

/** Row in the remediation history table (GET /agent/{id}/compliance/remediations, paginated). */
export interface RemediationRecord {
  oid: string;
  agentId: string;
  checkId: string;
  checkName: string;
  framework: string;
  actionId: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'ROLLED_BACK' | 'ACKNOWLEDGED';
  initiatedByEmail: string;
  riskLevel: string;
  preStatus: string;
  postStatus: string | null;
  errorDetail: string | null;
  createdAt: string;
  completedAt: string | null;
}

/**
 * Real-time compliance event pushed by the backend on STOMP topic
 * `/topic/compliance/{tenantId}`. Published by
 * `AgentCommandService.completeCommand()` after any compliance-* command
 * completes. Consumers should refresh the affected views when they see
 * a `command-completed` event.
 */
export interface ComplianceEvent {
  type: 'command-completed';
  commandId: string;
  agentId: string;
  /** `compliance-remediate` | `compliance-scan` | `compliance-rescan`. */
  commandType: string;
  success: boolean;
}

// ======================== FINOPS MODELS ========================

export interface ZombieProcessResponse {
  oid: string;
  processName: string;
  pid: number;
  cpuPercent: number;
  ramPercent: number;
  ramMb: number;
  uptimeHours: number;
  userName: string | null;
  capturedAt: string;
}

export interface FilesystemAlertResponse {
  oid: string;
  agentId: string;
  agentLabel: string;
  hostname: string;
  reportType: string;
  path: string;
  sizeBytes: number;
  lastModified: string | null;
  growthRateMbPerDay: number | null;
  daysInactive: number | null;
  recommendation: string | null;
  resolved: boolean;
  capturedAt: string;
}

// ======================== INCIDENT / AI MODELS ========================

export interface IncidentResponse {
  oid: string;
  agentId: string;
  agentLabel: string;
  hostname: string;
  incidentType: string;
  serviceName: string | null;
  llmAnalysis: string | null;
  llmFix: string | null;
  severity: string;
  resolved: boolean;
  detectedAt: string;
  resolvedAt: string | null;
}

export interface NlCommandResponse {
  conversationId: string;
  agentId: string;
  question: string;
  commands: string[];
  commandIds: string[];
  status: string;
  directResponse: string | null;
}

export interface NlSummaryResponse {
  conversationId: string;
  originalQuestion: string;
  summary: string;
}

// ======================== BULK COMMAND MODELS ========================

export interface BulkCommandRequest {
  commandType: string;
  payload?: string;
  environment?: string;
  role?: string;
}

export interface BulkCommandResponse {
  commandsIssued: number;
  totalMatchingAgents: number;
  commandType: string;
  environment: string | null;
  role: string | null;
}

// ======================== AUDIT MODELS ========================

export interface AuditLogResponse {
  oid: string;
  userId: string | null;
  agentId: string | null;
  action: string;
  resourceType: string | null;
  resourceId: string | null;
  details: Record<string, any> | null;
  ipAddress: string | null;
  performedAt: string;
}

// ======================== NOTIFICATION MODELS ========================

export interface NotificationPreferenceResponse {
  oid: string;
  alertType: string;
  emailEnabled: boolean;
  whatsappEnabled: boolean;
  dashboardEnabled: boolean;
  whatsappNumber: string | null;
  quietHoursStart: number | null;
  quietHoursEnd: number | null;
}

export interface NotificationPreferenceUpdateRequest {
  emailEnabled?: boolean;
  whatsappEnabled?: boolean;
  dashboardEnabled?: boolean;
  whatsappNumber?: string;
  quietHoursStart?: number;
  quietHoursEnd?: number;
}

// ======================== DATA RESIDENCY MODELS ========================

export interface DataResidencyResponse {
  agentId: string;
  hostname: string;
  awsRegion: string | null;
  enforceDataResidency: boolean;
  allowedRegions: string[];
  compliant: boolean;
}

export interface DataResidencyUpdateRequest {
  enforceDataResidency: boolean;
  allowedRegions: string[];
}

// ======================== REQUEST MODELS ========================

export interface AgentRegisterRequest {
  label: string;
  osType?: string;
  accountId?: string;
  environment?: string;
  role?: string;
}

export interface AgentUpdateRequest {
  label?: string;
  accountId?: string;
  environment?: string;
  role?: string;
}

export interface AgentCommandRequest {
  agentId: string;
  commandType: string;
  payload?: string;
}

// ======================== CONSTANTS ========================

export const AGENT_ENVIRONMENTS = [
  { value: 'production', label: 'Production' },
  { value: 'staging', label: 'Staging' },
  { value: 'development', label: 'Development' },
  { value: 'testing', label: 'Testing' },
];

export const AGENT_ROLES = [
  { value: 'general', label: 'General' },
  { value: 'web', label: 'Web Server' },
  { value: 'database', label: 'Database' },
  { value: 'cache', label: 'Cache' },
  { value: 'worker', label: 'Worker' },
  { value: 'load-balancer', label: 'Load Balancer' },
  { value: 'monitoring', label: 'Monitoring' },
];

export const COMMAND_TYPES = [
  { value: 'restart-service', label: 'Restart Service' },
  { value: 'apply-patches', label: 'Apply Patches' },
  { value: 'run-diagnostic', label: 'Run Diagnostic' },
  { value: 'collect-logs', label: 'Collect Logs' },
  { value: 'update-agent', label: 'Update Agent' },
];

export const COMPLIANCE_FRAMEWORKS = [
  { value: 'PCI_DSS',       label: 'PCI DSS 4.0' },
  { value: 'ISO_27001',     label: 'ISO 27001:2022' },
  { value: 'CIS_BENCHMARK', label: 'CIS Benchmark' },
  { value: 'DISA_STIG',     label: 'DISA STIG' },
  { value: 'NIST_800_53',   label: 'NIST 800-53' },
  { value: 'SOC2',          label: 'SOC 2 Type II' },
  { value: 'HIPAA',         label: 'HIPAA' },
  { value: 'GDPR',          label: 'GDPR' },
  { value: 'CIS_DOCKER',    label: 'CIS Docker' },
  { value: 'CIS_K8S',       label: 'CIS Kubernetes' },
];

export const AUDIT_ACTIONS = [
  { value: 'AGENT_REGISTERED', label: 'Agent Registered' },
  { value: 'COMMAND_ISSUED', label: 'Command Issued' },
  { value: 'LICENSE_ACTIVATED', label: 'License Activated' },
  { value: 'SEAT_CLAIMED', label: 'Seat Claimed' },
  { value: 'SEAT_RELEASED', label: 'Seat Released' },
  { value: 'EVIDENCE_ACCESSED', label: 'Evidence Accessed' },
];

export const AWS_REGIONS = [
  { value: 'us-east-1', label: 'US East (N. Virginia)' },
  { value: 'us-west-2', label: 'US West (Oregon)' },
  { value: 'eu-west-1', label: 'EU (Ireland)' },
  { value: 'eu-central-1', label: 'EU (Frankfurt)' },
  { value: 'ap-south-1', label: 'Asia Pacific (Mumbai)' },
  { value: 'ap-southeast-1', label: 'Asia Pacific (Singapore)' },
  { value: 'ap-northeast-1', label: 'Asia Pacific (Tokyo)' },
];
