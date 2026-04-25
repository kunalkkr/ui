import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { Report, GenerateReportRequest, ReportDownloadResponse } from '../../../core/models';

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private readonly api = inject(ApiService);

  getReports(): Observable<Report[]> {
    return this.api.get<Report[]>('/reports');
  }

  generate(request: GenerateReportRequest): Observable<Report> {
    return this.api.post<Report>('/reports/generate', request);
  }

  getDownloadUrl(id: string): Observable<ReportDownloadResponse> {
    return this.api.get<ReportDownloadResponse>(`/reports/${id}/download`);
  }
}
