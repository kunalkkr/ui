import { Component, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { InvoicingService } from '../../services/invoicing.service';
import { AddAdjustmentRequest, InvoiceDetail } from '../../models/invoicing.model';

@Component({
  selector: 'vy-add-adjustment-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule, DecimalPipe,
    MatButtonModule, MatButtonToggleModule, MatDialogModule,
    MatFormFieldModule, MatInputModule,
  ],
  template: `
    <div class="aa">
      <h2 class="aa__title">Add adjustment</h2>
      <p class="aa__sub">
        Adds a new ADJUSTMENT line on <b>{{ data.invoice.invoiceNumber }}</b>.
        Current total: {{ data.invoice.currency }} {{ data.invoice.totalDue | number:'1.2-2' }}.
      </p>

      <div class="aa__row">
        <mat-button-toggle-group [(ngModel)]="kind">
          <mat-button-toggle value="charge">Charge</mat-button-toggle>
          <mat-button-toggle value="credit">Credit</mat-button-toggle>
        </mat-button-toggle-group>
        <mat-form-field appearance="outline" class="aa__f">
          <mat-label>Amount ({{ data.invoice.currency }})</mat-label>
          <input matInput type="number" [(ngModel)]="amount" />
        </mat-form-field>
      </div>

      <mat-form-field appearance="outline" class="aa__full">
        <mat-label>Line description</mat-label>
        <input matInput [(ngModel)]="description" placeholder="e.g. Goodwill credit for SLA breach" />
      </mat-form-field>

      <mat-form-field appearance="outline" class="aa__full">
        <mat-label>Reason (required, audit log)</mat-label>
        <textarea matInput rows="2" [(ngModel)]="reason"></textarea>
      </mat-form-field>

      @if (amount > 0) {
        <div class="aa__preview">
          New total: {{ data.invoice.currency }}
          <b>{{ (data.invoice.totalDue + effectiveAmount()) | number:'1.2-2' }}</b>
        </div>
      }

      <div class="aa__actions">
        <button mat-button (click)="close()">Cancel</button>
        <button mat-flat-button color="primary" [disabled]="!canSubmit() || submitting()" (click)="submit()">
          @if (submitting()) { Adding… } @else { Add adjustment line }
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .aa { padding: 20px 22px; min-width: 480px; max-width: 520px; display: flex; flex-direction: column; gap: 10px; }
    .aa__title { margin: 0; font-size: 18px; font-weight: 700; color: var(--vy-text-primary); }
    .aa__sub { margin: 2px 0 10px; font-size: 12.5px; color: var(--vy-text-secondary); }
    .aa__row { display: flex; gap: 10px; align-items: flex-start; }
    .aa__f { flex: 1; }
    .aa__full { width: 100%; }
    .aa__preview { padding: 10px 12px; background: var(--vy-bg-elevated); border-radius: 8px; font-size: 13px; color: var(--vy-text-primary); }
    .aa__actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
  `],
})
export class AddAdjustmentDialogComponent {
  readonly data: { invoice: InvoiceDetail } = inject(MAT_DIALOG_DATA);
  private readonly api = inject(InvoicingService);
  private readonly ref = inject(MatDialogRef<AddAdjustmentDialogComponent>);
  private readonly snack = inject(MatSnackBar);

  kind: 'charge' | 'credit' = 'credit';
  amount = 0;
  description = '';
  reason = '';
  submitting = signal(false);

  // Plain methods — depend on ngModel-bound class fields, which aren't
  // signals. `computed()` over them would never recompute (no signal deps),
  // leaving the submit button stuck on its initial `false`.
  effectiveAmount(): number {
    return this.kind === 'credit' ? -Math.abs(this.amount) : Math.abs(this.amount);
  }

  canSubmit(): boolean {
    return this.amount > 0 && !!this.description && !!this.reason;
  }

  submit(): void {
    this.submitting.set(true);
    const req: AddAdjustmentRequest = {
      amount: this.effectiveAmount(),
      description: this.description,
      reason: this.reason,
    };
    this.api.addAdjustment(this.data.invoice.oid, req).subscribe({
      next: updated => { this.submitting.set(false); this.ref.close(updated); },
      error: err => {
        this.submitting.set(false);
        this.snack.open(err?.error?.message ?? 'Failed to add adjustment', 'Close', { duration: 5000 });
      },
    });
  }

  close(): void { this.ref.close(); }
}
