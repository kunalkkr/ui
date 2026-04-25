import { Component, OnInit, inject, signal } from '@angular/core';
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
import { InvoiceDetail, PaymentMethod, RecordPaymentRequest } from '../../models/invoicing.model';

@Component({
  selector: 'vy-record-payment-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule, DecimalPipe,
    MatButtonModule, MatDialogModule, MatFormFieldModule,
    MatIconModule, MatInputModule, MatSelectModule,
  ],
  template: `
    <div class="rp">
      <h2 class="rp__title">Record payment</h2>
      <p class="rp__sub">
        Invoice <b>{{ data.invoice.invoiceNumber }}</b> ·
        outstanding <b>{{ data.invoice.currency }} {{ data.invoice.remainingDue | number:'1.2-2' }}</b>
      </p>

      <div class="rp__row">
        <mat-form-field appearance="outline" class="rp__f">
          <mat-label>Method</mat-label>
          <mat-select [(ngModel)]="methodId" (selectionChange)="onMethodChange()">
            @for (m of methods(); track m.oid) {
              <mat-option [value]="m.oid">{{ m.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" class="rp__f">
          <mat-label>Received on</mat-label>
          <input matInput type="date" [(ngModel)]="receivedAt" />
        </mat-form-field>
      </div>

      <div class="rp__row">
        <mat-form-field appearance="outline" class="rp__f">
          <mat-label>Currency</mat-label>
          <mat-select [(ngModel)]="paymentCurrency" (selectionChange)="recompute()">
            @for (c of currencyOptions(); track c) {
              <mat-option [value]="c">{{ c }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" class="rp__f rp__f--wide">
          <mat-label>Amount</mat-label>
          <input matInput type="number" [(ngModel)]="paymentAmount" (input)="recompute()" />
        </mat-form-field>
      </div>

      <mat-form-field appearance="outline" class="rp__full">
        <mat-label>Reference {{ referenceRequired() ? '(required)' : '(optional)' }}</mat-label>
        <input matInput [(ngModel)]="reference" [required]="referenceRequired()" />
      </mat-form-field>

      @if (needsFx()) {
        <div class="rp__fx">
          <div class="rp__fx-head">Conversion</div>
          <div class="rp__row">
            <mat-form-field appearance="outline" class="rp__f">
              <mat-label>1 {{ data.invoice.currency }} =</mat-label>
              <input matInput type="number" [(ngModel)]="exchangeRate" (input)="recompute()" />
              <span matSuffix>{{ paymentCurrency }}</span>
            </mat-form-field>
            <div class="rp__converted">
              <div class="rp__converted-label">Credited</div>
              <div class="rp__converted-value">{{ data.invoice.currency }} {{ convertedAmount() | number:'1.2-2' }}</div>
            </div>
          </div>
        </div>
      }

      @if (previewOutcome()) {
        <div class="rp__preview" [attr.data-tone]="previewOutcome()?.tone">
          {{ previewOutcome()?.text }}
        </div>
      }

      <mat-form-field appearance="outline" class="rp__full">
        <mat-label>Notes (optional)</mat-label>
        <textarea matInput rows="2" [(ngModel)]="notes"></textarea>
      </mat-form-field>

      <div class="rp__actions">
        <button mat-button (click)="close()">Cancel</button>
        <button mat-flat-button color="primary"
                [disabled]="!canSubmit() || submitting()"
                (click)="submit()">
          @if (submitting()) { Recording… } @else { Record payment }
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .rp { padding: 20px 22px; min-width: 500px; max-width: 560px; display: flex; flex-direction: column; gap: 10px; }
    .rp__title { margin: 0; font-size: 18px; font-weight: 700; color: var(--vy-text-primary); }
    .rp__sub { margin: 2px 0 10px; font-size: 12.5px; color: var(--vy-text-secondary); }
    .rp__row { display: flex; gap: 10px; }
    .rp__f { flex: 1; min-width: 0; }
    .rp__f--wide { flex: 2; }
    .rp__full { width: 100%; }
    .rp__fx {
      padding: 12px 14px; border-radius: 10px;
      background: var(--vy-bg-elevated); border: 1px dashed var(--vy-border);
    }
    .rp__fx-head { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--vy-text-muted); margin-bottom: 8px; }
    .rp__converted { flex: 1; min-width: 0; }
    .rp__converted-label { font-size: 11px; color: var(--vy-text-muted); }
    .rp__converted-value { font-size: 18px; font-weight: 800; color: var(--vy-success); font-variant-numeric: tabular-nums; }
    .rp__preview { padding: 10px 12px; border-radius: 8px; font-size: 12.5px; font-weight: 600; }
    .rp__preview[data-tone="ok"] { background: rgba(34,197,94,0.12); color: #4ade80; border: 1px solid rgba(34,197,94,0.3); }
    .rp__preview[data-tone="amber"] { background: rgba(245,158,11,0.12); color: #f59e0b; border: 1px solid rgba(245,158,11,0.3); }
    .rp__actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
  `],
})
export class RecordPaymentDialogComponent implements OnInit {
  readonly data: { invoice: InvoiceDetail } = inject(MAT_DIALOG_DATA);
  private readonly api = inject(InvoicingService);
  private readonly ref = inject(MatDialogRef<RecordPaymentDialogComponent>);
  private readonly snack = inject(MatSnackBar);

  methods = signal<PaymentMethod[]>([]);
  submitting = signal(false);

  methodId = '';
  paymentCurrency = this.data.invoice.currency;
  paymentAmount = this.data.invoice.remainingDue;
  exchangeRate = 1;
  reference = '';
  receivedAt = new Date().toISOString().slice(0, 10);
  notes = '';

  // These derived values depend on plain ngModel-bound fields (methodId,
  // paymentCurrency, paymentAmount, exchangeRate, reference) — not signals.
  // `computed()` only re-runs when its *signal* dependencies change, so using
  // it here would cache the initial value forever and the submit button would
  // stay disabled. Plain methods re-evaluate on every change-detection pass,
  // which is the behaviour we want.
  selectedMethod(): PaymentMethod | null {
    return this.methods().find(m => m.oid === this.methodId) ?? null;
  }

  currencyOptions(): string[] {
    const m = this.selectedMethod();
    if (!m || !m.allowedCurrencies) {
      return [this.data.invoice.currency, 'USD', 'INR', 'EUR'].filter((c, i, a) => a.indexOf(c) === i);
    }
    return m.allowedCurrencies.split(',').map(c => c.trim().toUpperCase());
  }

  needsFx(): boolean {
    return this.paymentCurrency?.toUpperCase() !== this.data.invoice.currency.toUpperCase();
  }

  convertedAmount(): number {
    if (!this.needsFx()) return this.paymentAmount;
    if (!this.exchangeRate || this.exchangeRate <= 0) return 0;
    return this.paymentAmount / this.exchangeRate;
  }

  referenceRequired(): boolean {
    return !!this.selectedMethod()?.requiresReference;
  }

  previewOutcome(): { tone: string; text: string } | null {
    const converted = this.convertedAmount();
    const remaining = this.data.invoice.remainingDue;
    if (converted <= 0) return null;
    const shortfall = remaining - converted;
    if (shortfall <= 1) {
      return { tone: 'ok', text: `Invoice will flip to PAID (shortfall ${this.fmt(Math.max(0, shortfall))})` };
    }
    if (converted >= remaining) {
      return { tone: 'ok', text: `Invoice will flip to PAID (over-payment ${this.fmt(converted - remaining)})` };
    }
    return { tone: 'amber', text: `Partial payment · ${this.fmt(remaining - converted)} still outstanding` };
  }

  canSubmit(): boolean {
    if (!this.methodId || !this.paymentAmount || this.paymentAmount <= 0) return false;
    if (this.referenceRequired() && !this.reference) return false;
    if (this.needsFx() && (!this.exchangeRate || this.exchangeRate <= 0)) return false;
    return true;
  }

  ngOnInit(): void {
    this.api.listPaymentMethods(true).subscribe({
      next: ms => {
        this.methods.set(ms);
        // Prefer a method whose allowed_currencies matches the invoice currency.
        const match = ms.find(m => !m.allowedCurrencies || m.allowedCurrencies.includes(this.data.invoice.currency));
        if (match) this.methodId = match.oid!;
      },
      error: () => {},
    });
  }

  onMethodChange(): void {
    // Reset payment currency to first allowed.
    const opts = this.currencyOptions();
    if (!opts.includes(this.paymentCurrency)) {
      this.paymentCurrency = opts[0] ?? this.data.invoice.currency;
    }
    this.recompute();
  }

  recompute(): void { /* signals handle it */ }

  submit(): void {
    this.submitting.set(true);
    const req: RecordPaymentRequest = {
      paymentMethodId: this.methodId,
      paymentCurrency: this.paymentCurrency.toUpperCase(),
      paymentAmount: this.paymentAmount,
      exchangeRate: this.exchangeRate || 1,
      reference: this.reference || null,
      receivedAt: this.receivedAt,
      notes: this.notes || null,
    };
    this.api.recordPayment(this.data.invoice.oid, req).subscribe({
      next: updated => { this.submitting.set(false); this.ref.close(updated); },
      error: err => {
        this.submitting.set(false);
        this.snack.open(err?.error?.message ?? 'Failed to record payment', 'Close', { duration: 5000 });
      },
    });
  }

  close(): void { this.ref.close(); }

  private fmt(v: number): string {
    return `${this.data.invoice.currency} ${v.toFixed(2)}`;
  }
}
