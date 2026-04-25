import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface CrashLoopHistoryPoint {
  day: string;
  count: number;
}

export interface ImageDigestHistoryEntry {
  digest: string;
  image: string;
  observedAt: string;
  source: string;
}

export interface RecentDeployEntry {
  oldDigest: string;
  newDigest: string;
  observedAt: string;
  correlatedIncidentId?: string | null;
}

/**
 * Phase 11 Session 16 — HTTP client for the Docker insights cards.
 */
@Injectable({ providedIn: 'root' })
export class DockerInsightsService {
  private readonly api = inject(ApiService);

  crashLoopHistory(serviceOid: string): Observable<CrashLoopHistoryPoint[]> {
    return this.api.get<CrashLoopHistoryPoint[]>(`/services/${serviceOid}/crash-loop-history`);
  }

  imageDigestHistory(serviceOid: string): Observable<ImageDigestHistoryEntry[]> {
    return this.api.get<ImageDigestHistoryEntry[]>(`/services/${serviceOid}/image-digest-history`);
  }

  recentDeploys(serviceOid: string): Observable<RecentDeployEntry[]> {
    return this.api.get<RecentDeployEntry[]>(`/services/${serviceOid}/recent-deploys`);
  }
}
