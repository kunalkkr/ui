import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { InvoicingService } from '../../services/invoicing.service';
import { InvoiceDetail } from '../../models/invoicing.model';

@Component({
  selector: 'vy-void-invoice-dialog',
  standalone: true,
  imports: [FormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule],
  template: `
    <div class="vi">
      <h2 class="vi__title">Void invoice</h2>
      <p class="vi__sub">
        Voiding <b>{{ data.invoice.invoiceNumber }}</b> preserves all history for audit but removes
        the liability. If you need to re-issue, create a new invoice.
      </p>
      <mat-form-field appearance="outline" class="vi__full">
        <mat-label>Reason (required)</mat-label>
        <textarea matInput rows="3" [(ngModel)]="reason" placeholder="Describe why you're voiding this invoice"></textarea>
      </mat-form-field>
      <div class="vi__actions">
        <button mat-button (click)="close()">Cancel</button>
        <button mat-flat-button color="warn" [disabled]="!reason || submitting()" (click)="submit()">
          @if (submitting()) { Voiding… } @else { Void invoice }
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .vi { padding: 20px 22px; min-width: 440px; max-width: 480px; display: flex; flex-direction: column; gap: 10px; }
    .vi__title { margin: 0; font-size: 18px; font-weight: 700; color: var(--vy-error); }
    .vi__sub { margin: 2px 0 10px; font-size: 12.5px; color: var(--vy-text-secondary); line-height: 1.55; }
    .vi__full { width: 100%; }
    .vi__actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
  `],
})
export class VoidInvoiceDialogComponent {
  readonly data: { invoice: InvoiceDetail } = inject(MAT_DIALOG_DATA);
  private readonly api = inject(InvoicingService);
  private readonly ref = inject(MatDialogRef<VoidInvoiceDialogComponent>);
  private readonly snack = inject(MatSnackBar);

  reason = '';
  submitting = signal(false);

  submit(): void {
    this.submitting.set(true);
    this.api.voidInvoice(this.data.invoice.oid, { reason: this.reason }).subscribe({
      next: updated => { this.submitting.set(false); this.ref.close(updated); },
      error: err => {
        this.submitting.set(false);
        this.snack.open(err?.error?.message ?? 'Failed to void', 'Close', { duration: 5000 });
      },
    });
  }

  close(): void { this.ref.close(); }
}
