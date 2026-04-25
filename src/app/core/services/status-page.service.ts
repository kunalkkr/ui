import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { StatusPage } from '../models';

@Injectable({ providedIn: 'root' })
export class StatusPageService {
  private readonly api = inject(ApiService);

  get(): Observable<StatusPage | null> {
    return this.api.get<StatusPage | null>('/settings/status-page');
  }

  create(payload: Partial<StatusPage>): Observable<StatusPage> {
    return this.api.post<StatusPage>('/settings/status-page', payload);
  }

  update(payload: Partial<StatusPage>): Observable<StatusPage> {
    return this.api.put<StatusPage>('/settings/status-page', payload);
  }

  delete(): Observable<void> {
    return this.api.delete<void>('/settings/status-page');
  }
}
