import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { PageResponse } from '../../../core/models';
import { SecurityScore, SecurityFinding, SecurityScanRequest, SecurityScanResponse } from '../../../core/models';

@Injectable({ providedIn: 'root' })
export class SecurityService {
  private readonly api = inject(ApiService);

  getScore(): Observable<SecurityScore> {
    return this.api.get<SecurityScore>('/security/score');
  }

  getFindings(page: number, size: number, severity?: string): Observable<PageResponse<SecurityFinding>> {
    const params: Record<string, string | number> = {};
    if (severity) params['severity'] = severity;
    return this.api.getPage<SecurityFinding>('/security/findings', { page, size }, params);
  }

  triggerScan(request: SecurityScanRequest): Observable<SecurityScanResponse> {
    return this.api.post<SecurityScanResponse>('/security/scan', request);
  }

  getReportDownloadUrl(reportId: string): Observable<{ downloadUrl: string }> {
    return this.api.get<{ downloadUrl: string }>(`/security/report/${reportId}/download`);
  }
}
