import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../../environments/environment';
import {
  AdapterMetadata,
  CloudMonitor,
  CreateCloudMonitorRequest,
  DiscoveredCloudTarget,
} from '../models/cloud-monitor.model';

/**
 * Phase 11 S17 — HTTP wrappers for the cloud-monitors REST endpoints.
 *
 * All responses flow through the backend {@code ApiResponse<T>}
 * envelope; the service unwraps {@code .data} on the way out so
 * components consume naked entities.
 */
@Injectable({ providedIn: 'root' })
export class CloudMonitorService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/cloud-monitors`;

  list(): Observable<CloudMonitor[]> {
    return this.http
      .get<{ data: CloudMonitor[] }>(this.base)
      .pipe(map((r) => r.data));
  }

  findOne(oid: string): Observable<CloudMonitor> {
    return this.http
      .get<{ data: CloudMonitor }>(`${this.base}/${oid}`)
      .pipe(map((r) => r.data));
  }

  listAdapters(): Observable<AdapterMetadata[]> {
    return this.http
      .get<{ data: AdapterMetadata[] }>(`${this.base}/adapters`)
      .pipe(map((r) => r.data));
  }

  create(req: CreateCloudMonitorRequest): Observable<CloudMonitor> {
    return this.http
      .post<{ data: CloudMonitor }>(this.base, req)
      .pipe(map((r) => r.data));
  }

  update(oid: string, req: CreateCloudMonitorRequest): Observable<CloudMonitor> {
    return this.http
      .put<{ data: CloudMonitor }>(`${this.base}/${oid}`, req)
      .pipe(map((r) => r.data));
  }

  delete(oid: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${oid}`);
  }

  discover(
    providerSlug: string,
    credentialsRef: string,
    hints: Record<string, unknown> = {},
  ): Observable<DiscoveredCloudTarget[]> {
    const params = new URLSearchParams({
      provider: providerSlug,
      credentialsRef,
    });
    return this.http
      .post<{ data: DiscoveredCloudTarget[] }>(
        `${this.base}/discover?${params.toString()}`,
        hints,
      )
      .pipe(map((r) => r.data));
  }
}
