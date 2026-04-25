import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvoicingService } from '../../services/invoicing.service';
import { SuperAdminService } from '../../../services/super-admin.service';
import { TenantSummary } from '../../../../../core/models/super-admin.model';
import {
  BillingSettings, CompanyProfile, ExchangeRate, NotificationTemplate,
  PaymentMethod, PlanPrice, RefundReason, TaxRate, TenantBillingProfile,
} from '../../models/invoicing.model';
import { MatAutocompleteModule } from '@angular/material/autocomplete';

@Component({
  selector: 'vy-billing-config',
  standalone: true,
  imports: [
    CommonModule, FormsModule, DecimalPipe, RouterLink,
    MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatTableModule, MatTabsModule, MatCheckboxModule,
    MatSlideToggleModule, MatDialogModule, MatProgressSpinnerModule,
    MatAutocompleteModule,
  ],
  templateUrl: './billing-config.component.html',
  styleUrl: './billing-config.component.scss',
})
export class BillingConfigComponent implements OnInit {
  private readonly api = inject(InvoicingService);
  private readonly saApi = inject(SuperAdminService);
  private readonly snack = inject(MatSnackBar);

  company = signal<CompanyProfile | null>(null);
  settings = signal<BillingSettings | null>(null);
  paymentMethods = signal<PaymentMethod[]>([]);
  planPrices = signal<PlanPrice[]>([]);
  taxRates = signal<TaxRate[]>([]);
  refundReasons = signal<RefundReason[]>([]);
  exchangeRates = signal<ExchangeRate[]>([]);
  notificationTemplates = signal<NotificationTemplate[]>([]);

  // Per-tenant billing profile editor state (scope §19.8).
  tenantSearch = '';
  tenantOptions = signal<TenantSummary[]>([]);
  selectedTenantId = signal<string | null>(null);
  selectedTenantName = signal<string>('');
  tenantProfile = signal<TenantBillingProfile | null>(null);

  saving = signal(false);

  // In-flight "add new" rows
  newPaymentMethod: PaymentMethod = this.blankPaymentMethod();
  newPlanPrice: PlanPrice = this.blankPlanPrice();
  newTaxRate: TaxRate = this.blankTaxRate();
  newRefundReason: RefundReason = this.blankRefundReason();
  newExchangeRate: ExchangeRate = this.blankExchangeRate();

  /** Docs panel shown beside each notification template. Codes are a fixed
   *  set — migration-seeded — so hardcoding the list here is appropriate. */
  readonly templateVariables: Record<string, string[]> = {
    INVOICE_SENT: ['invoiceNumber', 'tenantName', 'currency', 'totalDue', 'dueDate', 'periodLabel', 'appUrl'],
    INVOICE_RESENT: ['invoiceNumber', 'tenantName', 'currency', 'totalDue', 'dueDate', 'periodLabel', 'appUrl'],
    PAYMENT_RECEIVED: ['invoiceNumber', 'tenantName', 'paymentCurrency', 'paymentAmount'],
    INVOICE_REFUNDED: ['invoiceNumber', 'tenantName', 'refundCurrency', 'refundAmount', 'refundReason'],
    INVOICE_VOIDED: ['invoiceNumber', 'tenantName', 'voidReason'],
    OVERDUE_REMINDER: ['invoiceNumber', 'tenantName', 'currency', 'totalDue', 'daysOverdue'],
    // State-aware resend variants (scope §21). Each gets the base set plus
    // the extras buildResendVariables attaches on the backend.
    INVOICE_RESENT_UNPAID: ['invoiceNumber', 'tenantName', 'currency', 'totalDue', 'dueDate', 'dueDateSuffix', 'periodLabel', 'appUrl'],
    INVOICE_RESENT_EDITED: ['invoiceNumber', 'tenantName', 'currency', 'totalDue', 'dueDate', 'dueDateSuffix', 'periodLabel', 'lastEditedAt', 'lastEditReason'],
    INVOICE_RESENT_PARTIAL: ['invoiceNumber', 'tenantName', 'currency', 'totalDue', 'dueDate', 'dueDateSuffix', 'paidToDate', 'remainingDue'],
    INVOICE_RESENT_PAID: ['invoiceNumber', 'tenantName', 'currency', 'totalDue', 'totalPaid', 'paidAt'],
    INVOICE_RESENT_OVERDUE: ['invoiceNumber', 'tenantName', 'currency', 'totalDue', 'daysOverdue', 'remainingDue'],
    INVOICE_RESENT_REFUNDED: ['invoiceNumber', 'tenantName', 'currency', 'totalDue', 'totalRefunded', 'refundedAt'],
  };

  ngOnInit(): void {
    this.api.getCompany().subscribe({ next: c => this.company.set(c), error: () => {} });
    this.api.getSettings().subscribe({ next: s => this.settings.set(s), error: () => {} });
    this.reloadPaymentMethods();
    this.reloadPlanPrices();
    this.reloadTaxRates();
    this.reloadRefundReasons();
    this.reloadExchangeRates();
    this.reloadNotificationTemplates();
    // Prime the tenant-picker on the Tenant profiles tab.
    this.saApi.getTenants({ page: 0, size: 20 }).subscribe({
      next: res => this.tenantOptions.set(res.content),
      error: () => {},
    });
  }

  // ─────────── Company profile ───────────
  saveCompany(): void {
    const c = this.company();
    if (!c) return;
    this.saving.set(true);
    this.api.updateCompany(c).subscribe({
      next: updated => { this.company.set(updated); this.saving.set(false); this.snack.open('Company profile saved', 'OK', { duration: 2500 }); },
      error: e => { this.saving.set(false); this.snack.open(e?.error?.message ?? 'Save failed', 'Close', { duration: 4000 }); },
    });
  }

  // ─────────── Settings ───────────
  saveSettings(): void {
    const s = this.settings();
    if (!s) return;
    this.saving.set(true);
    this.api.updateSettings(s).subscribe({
      next: updated => { this.settings.set(updated); this.saving.set(false); this.snack.open('Settings saved', 'OK', { duration: 2500 }); },
      error: e => { this.saving.set(false); this.snack.open(e?.error?.message ?? 'Save failed', 'Close', { duration: 4000 }); },
    });
  }

  // ─────────── Payment methods ───────────
  reloadPaymentMethods(): void {
    this.api.listPaymentMethods(false).subscribe({ next: m => this.paymentMethods.set(m), error: () => {} });
  }
  addPaymentMethod(): void {
    this.api.createPaymentMethod(this.newPaymentMethod).subscribe({
      next: () => { this.newPaymentMethod = this.blankPaymentMethod(); this.reloadPaymentMethods(); },
      error: e => this.snack.open(e?.error?.message ?? 'Add failed', 'Close', { duration: 4000 }),
    });
  }
  updatePaymentMethod(m: PaymentMethod): void {
    this.api.updatePaymentMethod(m.oid!, m).subscribe({
      next: () => this.snack.open('Updated', 'OK', { duration: 2000 }),
      error: e => this.snack.open(e?.error?.message ?? 'Update failed', 'Close', { duration: 4000 }),
    });
  }
  deletePaymentMethod(m: PaymentMethod): void {
    if (!confirm(`Disable "${m.label}"?`)) return;
    this.api.deletePaymentMethod(m.oid!).subscribe({ next: () => this.reloadPaymentMethods() });
  }

  // ─────────── Plan prices ───────────
  reloadPlanPrices(): void {
    this.api.listPlanPrices().subscribe({ next: p => this.planPrices.set(p), error: () => {} });
  }
  addPlanPrice(): void {
    this.api.createPlanPrice(this.newPlanPrice).subscribe({
      next: () => { this.newPlanPrice = this.blankPlanPrice(); this.reloadPlanPrices(); },
      error: e => this.snack.open(e?.error?.message ?? 'Add failed', 'Close', { duration: 4000 }),
    });
  }
  deletePlanPrice(p: PlanPrice): void {
    if (!confirm(`Delete price row for ${p.plan}/${p.currency}?`)) return;
    this.api.deletePlanPrice(p.oid!).subscribe({ next: () => this.reloadPlanPrices() });
  }

  // ─────────── Tax rates ───────────
  reloadTaxRates(): void {
    this.api.listTaxRates().subscribe({ next: t => this.taxRates.set(t), error: () => {} });
  }
  addTaxRate(): void {
    this.api.createTaxRate(this.newTaxRate).subscribe({
      next: () => { this.newTaxRate = this.blankTaxRate(); this.reloadTaxRates(); },
      error: e => this.snack.open(e?.error?.message ?? 'Add failed', 'Close', { duration: 4000 }),
    });
  }
  updateTaxRate(t: TaxRate): void {
    this.api.updateTaxRate(t.oid!, t).subscribe({
      next: () => this.snack.open('Updated', 'OK', { duration: 2000 }),
      error: e => this.snack.open(e?.error?.message ?? 'Update failed', 'Close', { duration: 4000 }),
    });
  }
  deleteTaxRate(t: TaxRate): void {
    if (!confirm(`Disable ${t.code}?`)) return;
    this.api.deleteTaxRate(t.oid!).subscribe({ next: () => this.reloadTaxRates() });
  }

  // ─────────── Refund reasons ───────────
  reloadRefundReasons(): void {
    this.api.listRefundReasons(false).subscribe({ next: r => this.refundReasons.set(r), error: () => {} });
  }
  addRefundReason(): void {
    this.api.createRefundReason(this.newRefundReason).subscribe({
      next: () => { this.newRefundReason = this.blankRefundReason(); this.reloadRefundReasons(); },
      error: e => this.snack.open(e?.error?.message ?? 'Add failed', 'Close', { duration: 4000 }),
    });
  }
  updateRefundReason(r: RefundReason): void {
    this.api.updateRefundReason(r.oid!, r).subscribe({
      next: () => this.snack.open('Updated', 'OK', { duration: 2000 }),
      error: e => this.snack.open(e?.error?.message ?? 'Update failed', 'Close', { duration: 4000 }),
    });
  }
  deleteRefundReason(r: RefundReason): void {
    if (!confirm(`Disable ${r.label}?`)) return;
    this.api.deleteRefundReason(r.oid!).subscribe({ next: () => this.reloadRefundReasons() });
  }

  // ─────────── Exchange rates ───────────
  reloadExchangeRates(): void {
    this.api.listExchangeRates({ page: 0, size: 50 }).subscribe({
      next: p => this.exchangeRates.set(p.content),
      error: () => {},
    });
  }
  addExchangeRate(): void {
    if (!this.newExchangeRate.effectiveFrom) {
      this.newExchangeRate.effectiveFrom = new Date().toISOString();
    }
    this.api.createExchangeRate(this.newExchangeRate).subscribe({
      next: () => { this.newExchangeRate = this.blankExchangeRate(); this.reloadExchangeRates(); },
      error: e => this.snack.open(e?.error?.message ?? 'Add failed', 'Close', { duration: 4000 }),
    });
  }
  deleteExchangeRate(r: ExchangeRate): void {
    if (!confirm(`Delete ${r.fromCurrency}→${r.toCurrency} @ ${r.rate}?`)) return;
    this.api.deleteExchangeRate(r.oid!).subscribe({ next: () => this.reloadExchangeRates() });
  }

  // ─────────── Notification templates ───────────
  reloadNotificationTemplates(): void {
    this.api.listNotificationTemplates().subscribe({
      next: list => this.notificationTemplates.set(list),
      error: () => {},
    });
  }
  saveNotificationTemplate(t: NotificationTemplate): void {
    this.api.updateNotificationTemplate(t.oid, t).subscribe({
      next: updated => {
        // Replace the row in the signal so the updatedAt refreshes.
        this.notificationTemplates.update(list =>
          list.map(row => row.oid === updated.oid ? updated : row));
        this.snack.open('Template saved', 'OK', { duration: 2500 });
      },
      error: e => this.snack.open(e?.error?.message ?? 'Save failed', 'Close', { duration: 4000 }),
    });
  }

  // ─────────── Tenant billing profile ───────────
  onTenantSearch(value: string | TenantSummary): void {
    if (typeof value !== 'string') return;
    this.saApi.getTenants({ page: 0, size: 20 }, value).subscribe({
      next: res => this.tenantOptions.set(res.content),
      error: () => {},
    });
  }
  onTenantPicked(t: TenantSummary): void {
    this.selectedTenantId.set(t.oid);
    this.selectedTenantName.set(t.companyName);
    this.tenantSearch = t.companyName;
    this.api.getTenantProfile(t.oid).subscribe({
      next: p => this.tenantProfile.set(p),
      error: () => this.tenantProfile.set(null),
    });
  }
  displayTenant(t: TenantSummary | null): string {
    return t?.companyName ?? '';
  }
  saveTenantProfile(): void {
    const tenantId = this.selectedTenantId();
    const profile = this.tenantProfile();
    if (!tenantId || !profile) return;
    this.api.updateTenantProfile(tenantId, profile).subscribe({
      next: updated => {
        this.tenantProfile.set(updated);
        this.snack.open('Tenant profile saved', 'OK', { duration: 2500 });
      },
      error: e => this.snack.open(e?.error?.message ?? 'Save failed', 'Close', { duration: 4000 }),
    });
  }
  clearDueDaysOverride(): void {
    const p = this.tenantProfile();
    if (!p) return;
    this.tenantProfile.set({ ...p, dueDaysOverride: null });
  }

  // ─────────── Blank-row factories ───────────
  private blankPaymentMethod(): PaymentMethod {
    return { code: '', label: '', icon: '', requiresReference: true, allowedCurrencies: null, active: true, displayOrder: 100 };
  }
  private blankPlanPrice(): PlanPrice {
    return { plan: 'STARTER', currency: 'USD', monthlyPrice: 0, annualPricePerMonth: null,
             effectiveFrom: new Date().toISOString().slice(0, 10), effectiveUntil: null };
  }
  private blankTaxRate(): TaxRate {
    return { code: '', label: '', ratePercent: 0, country: null,
             effectiveFrom: new Date().toISOString().slice(0, 10), effectiveUntil: null, active: true };
  }
  private blankRefundReason(): RefundReason {
    return { code: '', label: '', requiresNotes: false, active: true, displayOrder: 100 };
  }
  private blankExchangeRate(): ExchangeRate {
    return { fromCurrency: 'USD', toCurrency: 'INR', rate: 0,
             effectiveFrom: new Date().toISOString(), source: 'MANUAL', notes: null };
  }
}
