import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { InvoicingService } from '../../services/invoicing.service';
import {
  InvoiceDetail, PaymentMethod, RecordRefundRequest, RefundReason,
} from '../../models/invoicing.model';

@Component({
  selector: 'vy-record-refund-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule, DecimalPipe,
    MatButtonModule, MatDialogModule, MatFormFieldModule,
    MatIconModule, MatInputModule, MatSelectModule,
  ],
  template: `
    <div class="rr">
      <h2 class="rr__title">Record refund</h2>
      <p class="rr__sub">
        Invoice <b>{{ data.invoice.invoiceNumber }}</b> ·
        paid so far <b>{{ data.invoice.currency }} {{ data.invoice.totalPaid | number:'1.2-2' }}</b>
      </p>

      <div class="rr__row">
        <mat-form-field appearance="outline" class="rr__f">
          <mat-label>Reason</mat-label>
          <mat-select [(ngModel)]="reasonId" (selectionChange)="onReasonChange()">
            @for (r of reasons(); track r.oid) {
              <mat-option [value]="r.oid">{{ r.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" class="rr__f">
          <mat-label>Refund method</mat-label>
          <mat-select [(ngModel)]="methodId" (selectionChange)="onMethodChange()">
            @for (m of methods(); track m.oid) {
              <mat-option [value]="m.oid">{{ m.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </div>

      @if (data.invoice.payments.length > 0) {
        <mat-form-field appearance="outline" class="rr__full">
          <mat-label>Linked payment (optional)</mat-label>
          <mat-select [(ngModel)]="linkedPaymentId">
            <mat-option [value]="null">— none —</mat-option>
            @for (p of activePayments(); track p.oid) {
              <mat-option [value]="p.oid">
                {{ p.paymentCurrency }} {{ p.paymentAmount | number:'1.2-2' }} · {{ p.paymentMethodLabel }} · {{ p.receivedAt }}
              </mat-option>
            }
          </mat-select>
        </mat-form-field>
      }

      <div class="rr__row">
        <mat-form-field appearance="outline" class="rr__f">
          <mat-label>Currency</mat-label>
          <mat-select [(ngModel)]="refundCurrency" (selectionChange)="recompute()">
            @for (c of currencyOptions(); track c) {
              <mat-option [value]="c">{{ c }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" class="rr__f rr__f--wide">
          <mat-label>Amount</mat-label>
          <input matInput type="number" [(ngModel)]="refundAmount" (input)="recompute()" />
        </mat-form-field>
      </div>

      @if (needsFx()) {
        <div class="rr__fx">
          <mat-form-field appearance="outline" class="rr__f">
            <mat-label>1 {{ data.invoice.currency }} =</mat-label>
            <input matInput type="number" [(ngModel)]="exchangeRate" (input)="recompute()" />
            <span matSuffix>{{ refundCurrency }}</span>
          </mat-form-field>
          <div class="rr__converted">
            <span class="rr__label">Debited</span>
            <span class="rr__value">{{ data.invoice.currency }} {{ convertedAmount() | number:'1.2-2' }}</span>
          </div>
        </div>
      }

      <mat-form-field appearance="outline" class="rr__full">
        <mat-label>Reference</mat-label>
        <input matInput [(ngModel)]="reference" />
      </mat-form-field>

      <mat-form-field appearance="outline" class="rr__full">
        <mat-label>Refunded on</mat-label>
        <input matInput type="date" [(ngModel)]="refundedAt" />
      </mat-form-field>

      <mat-form-field appearance="outline" class="rr__full">
        <mat-label>Notes {{ notesRequired() ? '(required)' : '(optional)' }}</mat-label>
        <textarea matInput rows="2" [(ngModel)]="notes" [required]="notesRequired()"></textarea>
      </mat-form-field>

      <div class="rr__actions">
        <button mat-button (click)="close()">Cancel</button>
        <button mat-flat-button color="primary" [disabled]="!canSubmit() || submitting()" (click)="submit()">
          @if (submitting()) { Recording… } @else { Record refund }
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .rr { padding: 20px 22px; min-width: 500px; max-width: 560px; display: flex; flex-direction: column; gap: 10px; }
    .rr__title { margin: 0; font-size: 18px; font-weight: 700; color: var(--vy-text-primary); }
    .rr__sub { margin: 2px 0 10px; font-size: 12.5px; color: var(--vy-text-secondary); }
    .rr__row { display: flex; gap: 10px; }
    .rr__f { flex: 1; min-width: 0; }
    .rr__f--wide { flex: 2; }
    .rr__full { width: 100%; }
    .rr__fx { display: flex; gap: 10px; align-items: center; padding: 10px; background: var(--vy-bg-elevated); border-radius: 8px; border: 1px dashed var(--vy-border); }
    .rr__converted { flex: 1; text-align: right; padding-right: 10px; }
    .rr__label { display: block; font-size: 11px; color: var(--vy-text-muted); }
    .rr__value { font-size: 16px; font-weight: 800; color: var(--vy-warning); font-variant-numeric: tabular-nums; }
    .rr__actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
  `],
})
export class RecordRefundDialogComponent implements OnInit {
  readonly data: { invoice: InvoiceDetail } = inject(MAT_DIALOG_DATA);
  private readonly api = inject(InvoicingService);
  private readonly ref = inject(MatDialogRef<RecordRefundDialogComponent>);
  private readonly snack = inject(MatSnackBar);

  reasons = signal<RefundReason[]>([]);
  methods = signal<PaymentMethod[]>([]);
  submitting = signal(false);

  reasonId = '';
  methodId = '';
  linkedPaymentId: string | null = null;
  refundCurrency = this.data.invoice.currency;
  refundAmount = 0;
  exchangeRate = 1;
  reference = '';
  refundedAt = new Date().toISOString().slice(0, 10);
  notes = '';

  readonly activePayments = computed(() => this.data.invoice.payments.filter(p => !p.reversedAt));

  readonly selectedReason = computed<RefundReason | null>(
    () => this.reasons().find(r => r.oid === this.reasonId) ?? null,
  );
  readonly selectedMethod = computed<PaymentMethod | null>(
    () => this.methods().find(m => m.oid === this.methodId) ?? null,
  );
  readonly currencyOptions = computed<string[]>(() => {
    const m = this.selectedMethod();
    if (!m || !m.allowedCurrencies) {
      return [this.data.invoice.currency, 'USD', 'INR', 'EUR'].filter((c, i, a) => a.indexOf(c) === i);
    }
    return m.allowedCurrencies.split(',').map(c => c.trim().toUpperCase());
  });
  readonly needsFx = computed(() =>
    this.refundCurrency?.toUpperCase() !== this.data.invoice.currency.toUpperCase(),
  );
  readonly convertedAmount = computed(() => {
    if (!this.needsFx()) return this.refundAmount;
    if (!this.exchangeRate || this.exchangeRate <= 0) return 0;
    return this.refundAmount / this.exchangeRate;
  });
  readonly notesRequired = computed(() => !!this.selectedReason()?.requiresNotes);
  readonly canSubmit = computed(() => {
    if (!this.reasonId || !this.methodId) return false;
    if (!this.refundAmount || this.refundAmount <= 0) return false;
    if (this.notesRequired() && !this.notes) return false;
    if (this.needsFx() && (!this.exchangeRate || this.exchangeRate <= 0)) return false;
    return true;
  });

  ngOnInit(): void {
    this.api.listRefundReasons(true).subscribe({ next: rs => this.reasons.set(rs), error: () => {} });
    this.api.listPaymentMethods(true).subscribe({ next: ms => this.methods.set(ms), error: () => {} });
  }

  onReasonChange(): void { /* signals handle it */ }

  onMethodChange(): void {
    const opts = this.currencyOptions();
    if (!opts.includes(this.refundCurrency)) {
      this.refundCurrency = opts[0] ?? this.data.invoice.currency;
    }
    this.recompute();
  }

  recompute(): void { /* signals handle it */ }

  submit(): void {
    this.submitting.set(true);
    const req: RecordRefundRequest = {
      refundReasonId: this.reasonId,
      refundMethodId: this.methodId,
      paymentId: this.linkedPaymentId,
      refundCurrency: this.refundCurrency.toUpperCase(),
      refundAmount: this.refundAmount,
      exchangeRate: this.exchangeRate || 1,
      reference: this.reference || null,
      refundedAt: this.refundedAt,
      notes: this.notes || null,
    };
    this.api.recordRefund(this.data.invoice.oid, req).subscribe({
      next: updated => { this.submitting.set(false); this.ref.close(updated); },
      error: err => {
        this.submitting.set(false);
        this.snack.open(err?.error?.message ?? 'Failed to record refund', 'Close', { duration: 5000 });
      },
    });
  }

  close(): void { this.ref.close(); }
}
