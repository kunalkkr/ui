import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { BackfillRequest, BackfillStatus, CloudAccount, CloudConnectRequest, PageResponse, PageRequest } from '../../../core/models';

@Injectable({ providedIn: 'root' })
export class CloudService {
  private readonly api = inject(ApiService);

  getAccounts(pageRequest: PageRequest): Observable<PageResponse<CloudAccount>> {
    return this.api.getPage<CloudAccount>('/cloud/accounts', pageRequest);
  }

  connect(request: CloudConnectRequest): Observable<CloudAccount> {
    return this.api.post<CloudAccount>('/cloud/connect', request);
  }

  triggerBackfill(accountId: string, request: BackfillRequest): Observable<BackfillStatus> {
    return this.api.post<BackfillStatus>(`/cloud/accounts/${accountId}/backfill`, request);
  }

  getBackfillStatus(accountId: string): Observable<BackfillStatus> {
    return this.api.get<BackfillStatus>(`/cloud/accounts/${accountId}/backfill/status`);
  }

  deleteAccount(accountId: string): Observable<void> {
    return this.api.delete<void>(`/cloud/accounts/${accountId}`);
  }

  hasAnyAccount(): Observable<boolean> {
    return this.api.get<boolean>('/cloud/accounts/has-any');
  }
}
