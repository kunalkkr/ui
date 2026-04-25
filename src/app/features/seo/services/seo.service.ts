import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { SeoScanResponse, SeoScanRequest } from '../../../core/models';

@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly api = inject(ApiService);

  getHistory(): Observable<SeoScanResponse[]> {
    return this.api.get<SeoScanResponse[]>('/seo/history');
  }

  triggerScan(request: SeoScanRequest): Observable<SeoScanResponse> {
    return this.api.post<SeoScanResponse>('/seo/scan', request);
  }

  rescan(scanId: string): Observable<SeoScanResponse> {
    return this.api.post<SeoScanResponse>(`/seo/scan/${scanId}/rescan`, {});
  }

  deleteScan(scanId: string): Observable<void> {
    return this.api.delete(`/seo/scan/${scanId}`);
  }
}
