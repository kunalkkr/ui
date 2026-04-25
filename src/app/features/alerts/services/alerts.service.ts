import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { AlertRule, CreateAlertRuleRequest, AlertLog, SmtpTestRequest } from '../../../core/models';

@Injectable({ providedIn: 'root' })
export class AlertsService {
  private readonly api = inject(ApiService);

  getRules(): Observable<AlertRule[]> {
    return this.api.get<AlertRule[]>('/alerts/rules');
  }

  createRule(request: CreateAlertRuleRequest): Observable<AlertRule> {
    return this.api.post<AlertRule>('/alerts/rules', request);
  }

  getLogs(): Observable<AlertLog[]> {
    return this.api.get<AlertLog[]>('/alerts/logs');
  }

  testSmtp(request: SmtpTestRequest): Observable<void> {
    return this.api.post<void>('/alerts/smtp/test', request);
  }
}
