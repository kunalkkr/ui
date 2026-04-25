import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../../core/services/api.service';
import { PageRequest, PageResponse } from '../../../../core/models';
import {
  AddAdjustmentRequest,
  BatchPreviewRow,
  BillingSettings,
  CompanyProfile,
  CreateDraftRequest,
  EditDraftRequest,
  ExchangeRate,
  InvoiceDetail,
  InvoiceRevision,
  InvoiceStatus,
  InvoiceSummary,
  NotificationTemplate,
  PaymentMethod,
  PlanPrice,
  RecordPaymentRequest,
  RecordRefundRequest,
  RefundReason,
  ReversePaymentRequest,
  ReverseRefundRequest,
  StatusCounts,
  TaxRate,
  TenantBillingProfile,
  VoidRequest,
} from '../models/invoicing.model';
import { environment } from '../../../../../environments/environment';
import { HttpClient } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class InvoicingService {
  private readonly api = inject(ApiService);
  private readonly http = inject(HttpClient);

  // ────────── Invoices ──────────
  list(page: PageRequest, filters: {
    tenantId?: string; status?: InvoiceStatus;
    periodFrom?: string; periodTo?: string;
    minAmount?: number; maxAmount?: number; search?: string;
  } = {}): Observable<PageResponse<InvoiceSummary>> {
    const params: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(filters)) {
      if (v != null && v !== '') params[k] = v as string | number | boolean;
    }
    return this.api.getPage('/superadmin/invoices', page, params);
  }

  stats(): Observable<StatusCounts> {
    return this.api.get('/superadmin/invoices/stats');
  }

  get(id: string): Observable<InvoiceDetail> {
    return this.api.get(`/superadmin/invoices/${id}`);
  }

  createDraft(req: CreateDraftRequest): Observable<InvoiceDetail> {
    return this.api.post('/superadmin/invoices', req);
  }

  edit(id: string, req: EditDraftRequest): Observable<InvoiceDetail> {
    return this.api.patch(`/superadmin/invoices/${id}`, req);
  }

  deleteDraft(id: string): Observable<void> {
    return this.api.delete(`/superadmin/invoices/${id}`);
  }

  send(id: string): Observable<InvoiceDetail> {
    return this.api.post(`/superadmin/invoices/${id}/send`, {});
  }

  resend(id: string): Observable<InvoiceDetail> {
    return this.api.post(`/superadmin/invoices/${id}/resend`, {});
  }

  voidInvoice(id: string, req: VoidRequest): Observable<InvoiceDetail> {
    return this.api.post(`/superadmin/invoices/${id}/void`, req);
  }

  addAdjustment(id: string, req: AddAdjustmentRequest): Observable<InvoiceDetail> {
    return this.api.post(`/superadmin/invoices/${id}/adjustments`, req);
  }

  recordPayment(id: string, req: RecordPaymentRequest): Observable<InvoiceDetail> {
    return this.api.post(`/superadmin/invoices/${id}/payments`, req);
  }

  reversePayment(id: string, paymentId: string, req: ReversePaymentRequest): Observable<InvoiceDetail> {
    return this.api.request('delete', `/superadmin/invoices/${id}/payments/${paymentId}`, req);
  }

  recordRefund(id: string, req: RecordRefundRequest): Observable<InvoiceDetail> {
    return this.api.post(`/superadmin/invoices/${id}/refunds`, req);
  }

  reverseRefund(id: string, refundId: string, req: ReverseRefundRequest): Observable<InvoiceDetail> {
    return this.api.request('delete', `/superadmin/invoices/${id}/refunds/${refundId}`, req);
  }

  revisions(id: string): Observable<InvoiceRevision[]> {
    return this.api.get(`/superadmin/invoices/${id}/revisions`);
  }

  // ────────── Batch generate ──────────
  batchPreview(periodMonth: string, tenantIds?: string[]): Observable<BatchPreviewRow[]> {
    return this.api.post('/superadmin/invoices/batch-preview', {
      periodMonth,
      tenantIds: tenantIds ?? null,
    });
  }

  batchCreate(periodMonth: string, tenantIds: string[]): Observable<InvoiceSummary[]> {
    return this.api.post('/superadmin/invoices/batch-create', {
      periodMonth,
      tenantIds,
    });
  }

  // ────────── CSV export ──────────
  // Downloads the filtered list as CSV via an authenticated request. Returns a
  // Blob so the caller can trigger a browser save without losing the auth
  // header (a plain <a download> would skip auth).
  exportCsv(filters: {
    tenantId?: string; status?: InvoiceStatus;
    periodFrom?: string; periodTo?: string;
    minAmount?: number; maxAmount?: number; search?: string;
  } = {}): Observable<Blob> {
    let url = `${environment.apiBaseUrl}/superadmin/invoices/export.csv`;
    const params: string[] = [];
    for (const [k, v] of Object.entries(filters)) {
      if (v != null && v !== '') params.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
    }
    if (params.length) url += '?' + params.join('&');
    return this.http.get(url, { responseType: 'blob' });
  }

  // ────────── Config ──────────
  getCompany(): Observable<CompanyProfile> { return this.api.get('/superadmin/billing/company'); }
  updateCompany(b: CompanyProfile): Observable<CompanyProfile> { return this.api.put('/superadmin/billing/company', b); }

  getSettings(): Observable<BillingSettings> { return this.api.get('/superadmin/billing/settings'); }
  updateSettings(b: BillingSettings): Observable<BillingSettings> { return this.api.put('/superadmin/billing/settings', b); }

  listPaymentMethods(activeOnly = false): Observable<PaymentMethod[]> {
    return this.api.get('/superadmin/billing/payment-methods', { activeOnly });
  }
  createPaymentMethod(m: PaymentMethod): Observable<PaymentMethod> { return this.api.post('/superadmin/billing/payment-methods', m); }
  updatePaymentMethod(id: string, m: PaymentMethod): Observable<PaymentMethod> { return this.api.put(`/superadmin/billing/payment-methods/${id}`, m); }
  deletePaymentMethod(id: string): Observable<void> { return this.api.delete(`/superadmin/billing/payment-methods/${id}`); }

  listPlanPrices(): Observable<PlanPrice[]> { return this.api.get('/superadmin/billing/plan-prices'); }
  createPlanPrice(p: PlanPrice): Observable<PlanPrice> { return this.api.post('/superadmin/billing/plan-prices', p); }
  updatePlanPrice(id: string, p: PlanPrice): Observable<PlanPrice> { return this.api.put(`/superadmin/billing/plan-prices/${id}`, p); }
  deletePlanPrice(id: string): Observable<void> { return this.api.delete(`/superadmin/billing/plan-prices/${id}`); }

  listTaxRates(): Observable<TaxRate[]> { return this.api.get('/superadmin/billing/tax-rates'); }
  createTaxRate(t: TaxRate): Observable<TaxRate> { return this.api.post('/superadmin/billing/tax-rates', t); }
  updateTaxRate(id: string, t: TaxRate): Observable<TaxRate> { return this.api.put(`/superadmin/billing/tax-rates/${id}`, t); }
  deleteTaxRate(id: string): Observable<void> { return this.api.delete(`/superadmin/billing/tax-rates/${id}`); }

  listRefundReasons(activeOnly = false): Observable<RefundReason[]> {
    return this.api.get('/superadmin/billing/refund-reasons', { activeOnly });
  }
  createRefundReason(r: RefundReason): Observable<RefundReason> { return this.api.post('/superadmin/billing/refund-reasons', r); }
  updateRefundReason(id: string, r: RefundReason): Observable<RefundReason> { return this.api.put(`/superadmin/billing/refund-reasons/${id}`, r); }
  deleteRefundReason(id: string): Observable<void> { return this.api.delete(`/superadmin/billing/refund-reasons/${id}`); }

  listExchangeRates(page: PageRequest, fromC?: string, toC?: string): Observable<PageResponse<ExchangeRate>> {
    const params: Record<string, string> = {};
    if (fromC) params['from'] = fromC;
    if (toC) params['to'] = toC;
    return this.api.getPage('/superadmin/billing/exchange-rates', page, params);
  }
  createExchangeRate(r: ExchangeRate): Observable<ExchangeRate> { return this.api.post('/superadmin/billing/exchange-rates', r); }
  deleteExchangeRate(id: string): Observable<void> { return this.api.delete(`/superadmin/billing/exchange-rates/${id}`); }

  getTenantProfile(tenantId: string): Observable<TenantBillingProfile> {
    return this.api.get(`/superadmin/billing/tenants/${tenantId}/profile`);
  }
  updateTenantProfile(tenantId: string, p: TenantBillingProfile): Observable<TenantBillingProfile> {
    return this.api.put(`/superadmin/billing/tenants/${tenantId}/profile`, p);
  }

  // ────────── Notification templates ──────────
  listNotificationTemplates(): Observable<NotificationTemplate[]> {
    return this.api.get('/superadmin/billing/notification-templates');
  }
  updateNotificationTemplate(id: string, t: NotificationTemplate): Observable<NotificationTemplate> {
    return this.api.put(`/superadmin/billing/notification-templates/${id}`, t);
  }
}
