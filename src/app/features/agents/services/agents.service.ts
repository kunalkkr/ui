import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { PageResponse } from '../../../core/models';
import {
  AgentStatus,
  AgentPageResponse,
  AgentRegisterRequest,
  AgentRegisterResponse,
  AgentUpdateRequest,
  AgentMetric,
  AgentMetricSummary,
  AgentMetricBucket,
  AgentCommandPageResponse,
  AgentCommandRequest,
  AgentCommandResponse,
  AgentAnomalyResponse,
  BulkCommandRequest,
  BulkCommandResponse,
  LicenseResponse,
  LicenseSeatResponse,
  LicenseActivateRequest,
  EvidenceResponse,
  ComplianceGaugeResponse,
  ComplianceScoreResponse,
  CheckResultResponse,
  ComplianceTrendPoint,
  RemediationInfo,
  RemediationRecord,
  ZombieProcessResponse,
  FilesystemAlertResponse,
  IncidentResponse,
  NlCommandResponse,
  NlSummaryResponse,
  AuditLogResponse,
  NotificationPreferenceResponse,
  NotificationPreferenceUpdateRequest,
  DataResidencyResponse,
  DataResidencyUpdateRequest,
} from '../../../core/models';

@Injectable({ providedIn: 'root' })
export class AgentsService {
  private readonly api = inject(ApiService);

  getStatus(environment?: string, role?: string): Observable<AgentStatus[]> {
    const params: Record<string, string> = {};
    if (environment) params['environment'] = environment;
    if (role) params['role'] = role;
    return this.api.get<AgentStatus[]>('/agent/status', params);
  }

  getStatusPaginated(
    page: number, size: number, sortBy: string, sortDir: string,
    environment?: string, role?: string,
  ): Observable<AgentPageResponse> {
    const params: Record<string, string | number> = { page, size, sortBy, sortDir };
    if (environment) params['environment'] = environment;
    if (role) params['role'] = role;
    return this.api.get<AgentPageResponse>('/agent/list', params);
  }

  register(request: AgentRegisterRequest): Observable<AgentRegisterResponse> {
    return this.api.post<AgentRegisterResponse>('/agent/register', request);
  }

  update(agentId: string, request: AgentUpdateRequest): Observable<AgentStatus> {
    return this.api.put<AgentStatus>(`/agent/${agentId}`, request);
  }

  deleteAgent(agentId: string): Observable<void> {
    return this.api.delete<void>(`/agent/${agentId}`);
  }

  getMetrics(agentId: string, hours: number = 1): Observable<AgentMetric[]> {
    return this.api.get<AgentMetric[]>(`/agent/${agentId}/metrics`, { hours });
  }

  getMetricSummary(agentId: string): Observable<AgentMetricSummary> {
    return this.api.get<AgentMetricSummary>(`/agent/${agentId}/metrics/summary`);
  }

  getDashboardMetrics(agentId: string, hours: number = 24): Observable<AgentMetricBucket[]> {
    return this.api.get<AgentMetricBucket[]>(`/agent/${agentId}/metrics/dashboard`, { hours });
  }

  issueCommand(request: AgentCommandRequest): Observable<AgentCommandResponse> {
    return this.api.post<AgentCommandResponse>('/agent/commands', request);
  }

  getCommandsPaginated(agentId: string, page: number, size: number): Observable<AgentCommandPageResponse> {
    return this.api.get<AgentCommandPageResponse>(`/agent/${agentId}/commands`, { page, size });
  }

  getConversationCommands(agentId: string, conversationId: string): Observable<AgentCommandResponse[]> {
    return this.api.get<AgentCommandResponse[]>(`/agent/${agentId}/commands/conversation/${conversationId}`);
  }

  // ======================== BULK COMMANDS ========================

  issueBulkCommand(request: BulkCommandRequest): Observable<BulkCommandResponse> {
    return this.api.post<BulkCommandResponse>('/agent/commands/bulk', request);
  }

  // ======================== ANOMALIES ========================

  getTenantAnomalies(): Observable<AgentAnomalyResponse[]> {
    return this.api.get<AgentAnomalyResponse[]>('/agent/anomalies');
  }

  getAgentAnomalies(agentId: string): Observable<AgentAnomalyResponse[]> {
    return this.api.get<AgentAnomalyResponse[]>(`/agent/${agentId}/anomalies`);
  }

  resolveAnomaly(anomalyId: string): Observable<void> {
    return this.api.put<void>(`/agent/anomalies/${anomalyId}/resolve`, {});
  }

  // ======================== LICENSE ========================

  getLicense(): Observable<LicenseResponse> {
    return this.api.get<LicenseResponse>('/license');
  }

  activateLicense(request: LicenseActivateRequest): Observable<LicenseResponse> {
    return this.api.post<LicenseResponse>('/license/activate', request);
  }

  getLicenseSeats(): Observable<LicenseSeatResponse[]> {
    return this.api.get<LicenseSeatResponse[]>('/license/seats');
  }

  releaseSeat(seatId: string): Observable<void> {
    return this.api.delete<void>(`/license/seats/${seatId}`);
  }

  // ======================== EVIDENCE ========================

  getAgentEvidence(agentId: string): Observable<EvidenceResponse[]> {
    return this.api.get<EvidenceResponse[]>(`/agent/${agentId}/evidence`);
  }

  getEvidenceDownloadUrl(evidenceId: string): Observable<{ downloadUrl: string }> {
    return this.api.get<{ downloadUrl: string }>(`/agent/evidence/${evidenceId}/url`);
  }

  // ======================== COMPLIANCE ========================

  getComplianceGauge(framework: string): Observable<ComplianceGaugeResponse> {
    return this.api.get<ComplianceGaugeResponse>('/agent/compliance/gauge', { framework });
  }

  getAgentCompliance(agentId: string): Observable<ComplianceScoreResponse[]> {
    return this.api.get<ComplianceScoreResponse[]>(`/agent/${agentId}/compliance`);
  }

  /**
   * Paginated scan history for one agent — backs the "group by scan" view.
   * Each row is one past scan (not just the latest per framework).
   */
  listComplianceScans(
    agentId: string,
    page: number = 0,
    size: number = 20,
    framework?: string,
  ): Observable<PageResponse<ComplianceScoreResponse>> {
    const params: Record<string, string> = {};
    if (framework) params['framework'] = framework;
    return this.api.getPage<ComplianceScoreResponse>(
      `/agent/${agentId}/compliance/scans`,
      { page, size },
      params,
    );
  }

  generateComplianceReport(framework: string): Observable<{ downloadUrl: string }> {
    return this.api.post<{ downloadUrl: string }>(`/agent/compliance/report?framework=${framework}`, {});
  }

  // ---- V49 / V52 check-level detail ----

  /** Per-check results for a specific scan (drill-down). */
  getComplianceChecks(
    agentId: string,
    scoreId: string,
    status?: string,
    severity?: string,
  ): Observable<CheckResultResponse[]> {
    const params: Record<string, string> = {};
    if (status) params['status'] = status;
    if (severity) params['severity'] = severity;
    return this.api.get<CheckResultResponse[]>(
      `/agent/${agentId}/compliance/${scoreId}/checks`, params,
    );
  }

  /** Top failed checks across all agents for a framework (dashboard tile). */
  getComplianceFailures(framework: string, severity?: string): Observable<CheckResultResponse[]> {
    const params: Record<string, string> = { framework };
    if (severity) params['severity'] = severity;
    return this.api.get<CheckResultResponse[]>('/agent/compliance/failures', params);
  }

  /** Compliance score over time for one agent + framework. */
  getComplianceTrend(
    agentId: string, framework: string, days: number = 30,
  ): Observable<ComplianceTrendPoint[]> {
    return this.api.get<ComplianceTrendPoint[]>(
      `/agent/${agentId}/compliance/trend`, { framework, days },
    );
  }

  // ---- V52 manual scan triggers ----

  /** Trigger a compliance scan on a single agent. */
  triggerComplianceScan(agentId: string, framework: string = 'ALL'): Observable<{ commandId: string }> {
    return this.api.post<{ commandId: string }>(
      `/agent/${agentId}/compliance/scan`, { framework },
    );
  }

  /** Re-scan specific checks on an agent (used after a manual fix). */
  triggerComplianceRescan(agentId: string, checkIds: string[]): Observable<{ commandId: string }> {
    return this.api.post<{ commandId: string }>(
      `/agent/${agentId}/compliance/rescan`, { checkIds },
    );
  }

  /** Bulk-trigger compliance scan on every ONLINE/DEGRADED agent in the tenant. */
  triggerComplianceScanAll(framework: string = 'ALL'): Observable<{ enqueued: number; framework: string }> {
    return this.api.post<{ enqueued: number; framework: string }>(
      '/agent/compliance/scan-all', { framework },
    );
  }

  // ---- V50 / V52 remediation ----

  /** Get remediation metadata for a specific failed check (confirm dialog). */
  getRemediationInfo(agentId: string, checkId: string): Observable<RemediationInfo> {
    return this.api.get<RemediationInfo>(
      `/agent/${agentId}/compliance/checks/${checkId}/remediation`,
    );
  }

  /** Apply an auto-fix. Creates a PENDING compliance_remediations row + enqueues command. */
  applyRemediation(
    agentId: string, checkId: string, actionId: string,
  ): Observable<RemediationRecord> {
    return this.api.post<RemediationRecord>(
      `/agent/${agentId}/compliance/remediate`, { checkId, actionId },
    );
  }

  /** Paginated remediation history for an agent. */
  getRemediationHistory(
    agentId: string, page: number = 0, size: number = 50,
  ): Observable<PageResponse<RemediationRecord>> {
    return this.api.getPage<RemediationRecord>(
      `/agent/${agentId}/compliance/remediations`, { page, size },
    );
  }

  // ======================== FINOPS ========================

  getZombieProcesses(agentId: string): Observable<ZombieProcessResponse[]> {
    return this.api.get<ZombieProcessResponse[]>(`/agent/${agentId}/zombies`);
  }

  getFilesystemAlerts(agentId: string): Observable<FilesystemAlertResponse[]> {
    return this.api.get<FilesystemAlertResponse[]>(`/agent/${agentId}/filesystem-alerts`);
  }

  resolveFilesystemAlert(alertId: string): Observable<void> {
    return this.api.put<void>(`/agent/filesystem-alerts/${alertId}/resolve`, {});
  }

  // ======================== INCIDENTS (RCA) ========================

  getTenantIncidents(): Observable<IncidentResponse[]> {
    return this.api.get<IncidentResponse[]>('/agent/incidents');
  }

  getAgentIncidents(agentId: string): Observable<IncidentResponse[]> {
    return this.api.get<IncidentResponse[]>(`/agent/${agentId}/incidents`);
  }

  resolveIncident(incidentId: string): Observable<void> {
    return this.api.put<void>(`/agent/incidents/${incidentId}/resolve`, {});
  }

  // ======================== AI / NL COMMANDS ========================

  askAgent(agentId: string, question: string): Observable<NlCommandResponse> {
    return this.api.post<NlCommandResponse>(`/agent/${agentId}/ask`, { question });
  }

  getNlSummary(conversationId: string, question: string, results: { command: string; output: string }[]): Observable<NlSummaryResponse> {
    return this.api.post<NlSummaryResponse>(`/agent/conversations/${conversationId}/summary?question=${encodeURIComponent(question)}`, results);
  }

  // ======================== AUDIT LOGS ========================

  getAuditLogs(params: { action?: string; from?: string; to?: string; page?: number; size?: number }): Observable<PageResponse<any>> {
    const { page = 0, size = 50, ...filters } = params;
    return this.api.getPage<any>('/audit-logs', { page, size }, filters as Record<string, string>);
  }

  // ======================== NOTIFICATION PREFERENCES ========================

  getNotificationPreferences(): Observable<NotificationPreferenceResponse[]> {
    return this.api.get<NotificationPreferenceResponse[]>('/notifications/preferences');
  }

  updateNotificationPreference(alertType: string, request: NotificationPreferenceUpdateRequest): Observable<NotificationPreferenceResponse> {
    return this.api.put<NotificationPreferenceResponse>(`/notifications/preferences/${alertType}`, request);
  }

  // ======================== DATA RESIDENCY ========================

  getDataResidency(agentId: string): Observable<DataResidencyResponse> {
    return this.api.get<DataResidencyResponse>(`/agent/${agentId}/data-residency`);
  }

  updateDataResidency(request: DataResidencyUpdateRequest): Observable<void> {
    return this.api.put<void>('/tenant/settings/data-residency', request);
  }
}
