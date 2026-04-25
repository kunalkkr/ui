import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  AlertSuppression,
  CreateAlertSuppressionRequest,
} from '../models';

/**
 * Phase 11 Session 5 — HTTP client for the alert-suppression endpoints.
 */
@Injectable({ providedIn: 'root' })
export class AlertSuppressionService {
  private readonly api = inject(ApiService);

  private readonly base = '/agents/services/suppressions';

  listActive(): Observable<AlertSuppression[]> {
    return this.api.get<AlertSuppression[]>(this.base);
  }

  create(request: CreateAlertSuppressionRequest): Observable<AlertSuppression> {
    return this.api.post<AlertSuppression>(this.base, request);
  }

  cancel(suppressionId: string): Observable<AlertSuppression> {
    return this.api.delete<AlertSuppression>(`${this.base}/${suppressionId}`);
  }
}
