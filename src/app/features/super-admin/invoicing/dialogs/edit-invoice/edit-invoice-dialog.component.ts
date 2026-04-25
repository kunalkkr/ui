import { Component, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { InvoicingService } from '../../services/invoicing.service';
import { EditDraftRequest, InvoiceDetail } from '../../models/invoicing.model';

@Component({
  selector: 'vy-edit-invoice-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule, DecimalPipe,
    MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule,
  ],
  template: `
    <div class="ei">
      <h2 class="ei__title">Edit invoice amounts</h2>
      <p class="ei__sub">
        @if (isDraft()) {
          <b>{{ data.invoice.invoiceNumber }}</b> is a <b>DRAFT</b> — edit freely. No revision is written until it is sent.
        } @else {
          <b>{{ data.invoice.invoiceNumber }}</b> has no payments yet — field-level edits are allowed.
          A revision will be recorded for each change.
        }
      </p>

      <table class="ei__table">
        <thead><tr><th>Field</th><th class="num">Current</th><th class="num">New</th></tr></thead>
        <tbody>
          <tr>
            <td>Cloud subtotal</td>
            <td class="num">{{ data.invoice.cloudSubtotal | number:'1.2-2' }}</td>
            <td class="num">
              <input type="number" [(ngModel)]="form.cloudSubtotal" class="ei__input" />
            </td>
          </tr>
          <tr>
            <td>Discount %</td>
            <td class="num">{{ data.invoice.discountPercent | number:'1.1-2' }}%</td>
            <td class="num">
              <input type="number" [(ngModel)]="form.discountPercent" class="ei__input" />
            </td>
          </tr>
          <tr>
            <td>Subscription fee</td>
            <td class="num">{{ data.invoice.subscriptionFee | number:'1.2-2' }}</td>
            <td class="num">
              <input type="number" [(ngModel)]="form.subscriptionFee" class="ei__input" />
            </td>
          </tr>
        </tbody>
      </table>

      <mat-form-field appearance="outline" class="ei__full">
        <mat-label>{{ isDraft() ? 'Reason (optional)' : 'Reason (required)' }}</mat-label>
        <textarea matInput rows="2" [(ngModel)]="reason"></textarea>
      </mat-form-field>

      <p class="ei__hint">
        Note: tax and total will be re-computed from the new base values. If this invoice already has payments,
        use <b>Add adjustment</b> instead (editing is blocked).
      </p>

      <div class="ei__actions">
        <button mat-button (click)="close()">Cancel</button>
        <button mat-flat-button color="primary" [disabled]="!canSubmit() || submitting()" (click)="submit()">
          @if (submitting()) { Saving… } @else { Save changes }
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .ei { padding: 20px 22px; min-width: 520px; max-width: 560px; display: flex; flex-direction: column; gap: 10px; }
    .ei__title { margin: 0; font-size: 18px; font-weight: 700; color: var(--vy-text-primary); }
    .ei__sub { margin: 2px 0 10px; font-size: 12.5px; color: var(--vy-text-secondary); line-height: 1.55; }
    .ei__table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .ei__table th, .ei__table td { padding: 10px; border-bottom: 1px solid var(--vy-border); }
    .ei__table th { font-size: 11px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--vy-text-muted); text-align: left; }
    .ei__table .num { text-align: right; font-variant-numeric: tabular-nums; }
    .ei__input {
      width: 100%; padding: 6px 8px;
      background: var(--vy-bg-elevated); color: var(--vy-text-primary);
      border: 1px solid var(--vy-border); border-radius: 6px; font-size: 13px;
      font-variant-numeric: tabular-nums;
    }
    .ei__full { width: 100%; }
    .ei__hint { font-size: 11.5px; color: var(--vy-text-muted); margin: 4px 0 0; line-height: 1.5; }
    .ei__actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
  `],
})
export class EditInvoiceDialogComponent {
  readonly data: { invoice: InvoiceDetail } = inject(MAT_DIALOG_DATA);
  private readonly api = inject(InvoicingService);
  private readonly ref = inject(MatDialogRef<EditInvoiceDialogComponent>);
  private readonly snack = inject(MatSnackBar);

  form = {
    cloudSubtotal: this.data.invoice.cloudSubtotal,
    discountPercent: this.data.invoice.discountPercent,
    subscriptionFee: this.data.invoice.subscriptionFee,
  };
  reason = '';
  submitting = signal(false);

  isDraft(): boolean { return this.data.invoice.status === 'DRAFT'; }

  /** DRAFT invoices don't require a reason (scope §11.3 — free edits). */
  canSubmit(): boolean {
    return this.isDraft() || !!this.reason;
  }

  submit(): void {
    this.submitting.set(true);
    const req: EditDraftRequest = {
      cloudSubtotal: this.form.cloudSubtotal,
      discountPercent: this.form.discountPercent,
      subscriptionFee: this.form.subscriptionFee,
      // Backend accepts empty/null reason for DRAFT; requires it for SENT+.
      reason: this.reason || (this.isDraft() ? 'Draft edit' : ''),
    };
    this.api.edit(this.data.invoice.oid, req).subscribe({
      next: updated => { this.submitting.set(false); this.ref.close(updated); },
      error: err => {
        this.submitting.set(false);
        this.snack.open(err?.error?.message ?? 'Edit failed', 'Close', { duration: 5000 });
      },
    });
  }

  close(): void { this.ref.close(); }
}
