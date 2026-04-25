import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../../environments/environment';
import {
  AddCredentialsRequest,
  CloudCredentials,
} from '../models/cloud-monitor.model';

/**
 * Phase 11 S17 — HTTP wrappers for cloud credentials CRUD.
 *
 * Credentials are write-only from the UI side — the backend never
 * returns the encrypted blob or the plaintext values. Operators see
 * only the slug, display name, and validation status.
 */
@Injectable({ providedIn: 'root' })
export class CloudCredentialService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/cloud-credentials`;

  list(): Observable<CloudCredentials[]> {
    return this.http
      .get<{ data: CloudCredentials[] }>(this.base)
      .pipe(map((r) => r.data));
  }

  add(req: AddCredentialsRequest): Observable<CloudCredentials> {
    return this.http
      .post<{ data: CloudCredentials }>(this.base, req)
      .pipe(map((r) => r.data));
  }

  delete(oid: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${oid}`);
  }
}
