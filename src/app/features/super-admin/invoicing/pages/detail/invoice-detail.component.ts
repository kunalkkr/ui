import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvoicingService } from '../../services/invoicing.service';
import { InvoiceDetail, InvoiceStatus } from '../../models/invoicing.model';
import { RecordPaymentDialogComponent } from '../../dialogs/record-payment/record-payment-dialog.component';
import { RecordRefundDialogComponent } from '../../dialogs/record-refund/record-refund-dialog.component';
import { AddAdjustmentDialogComponent } from '../../dialogs/add-adjustment/add-adjustment-dialog.component';
import { VoidInvoiceDialogComponent } from '../../dialogs/void-invoice/void-invoice-dialog.component';
import { EditInvoiceDialogComponent } from '../../dialogs/edit-invoice/edit-invoice-dialog.component';

const STATUS_TONE: Record<InvoiceStatus, string> = {
  DRAFT: 'grey', SENT: 'blue', PARTIAL: 'amber',
  PAID: 'green', OVERDUE: 'red', REFUNDED: 'purple', VOID: 'black',
};

@Component({
  selector: 'vy-invoice-detail',
  standalone: true,
  imports: [
    CommonModule, RouterLink,
    MatButtonModule, MatIconModule, MatMenuModule, MatTooltipModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './invoice-detail.component.html',
  styleUrl: './invoice-detail.component.scss',
})
export class InvoiceDetailComponent implements OnInit {
  private readonly api = inject(InvoicingService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly statusTone = (s: InvoiceStatus) => STATUS_TONE[s];

  readonly invoice = signal<InvoiceDetail | null>(null);
  readonly loading = signal(false);

  readonly activePayments = computed(
    () => this.invoice()?.payments.filter(p => !p.reversedAt) ?? [],
  );
  readonly activeRefunds = computed(
    () => this.invoice()?.refunds.filter(r => !r.reversedAt) ?? [],
  );

  readonly canSend = computed(() => this.invoice()?.status === 'DRAFT');
  /**
   * Edit amounts is allowed when:
   *  - DRAFT — free edit (scope §11.3: "DRAFT — free edit / delete").
   *  - SENT / PARTIAL / OVERDUE with no payments — audited edit, writes revision.
   * Blocked once payments exist (use Add adjustment), or for VOID / REFUNDED.
   */
  readonly canEdit = computed(() => {
    const i = this.invoice();
    if (!i) return false;
    if (i.status === 'DRAFT') return true;
    if (i.status === 'VOID' || i.status === 'REFUNDED') return false;
    return i.totalPaid === 0;
  });
  readonly canPay = computed(() => {
    const s = this.invoice()?.status;
    return s === 'SENT' || s === 'PARTIAL' || s === 'OVERDUE';
  });
  /**
   * Record-refund is allowed whenever the status permits it (everything
   * except DRAFT / VOID, including REFUNDED so admins can issue an extra
   * refund after reversing an earlier one) AND there is any money on file
   * to refund (active payments or refunds). The backend enforces the
   * amount cap; this predicate just gates visibility.
   */
  readonly canRefund = computed(() => {
    const i = this.invoice();
    if (!i) return false;
    if (i.status === 'DRAFT' || i.status === 'VOID') return false;
    return (i.totalPaid ?? 0) > 0 || (i.totalRefunded ?? 0) > 0;
  });
  readonly canVoid = computed(() => {
    const s = this.invoice()?.status;
    return s && s !== 'VOID';
  });
  /** Adjustments are a post-send concept — drafts use plain Edit instead. */
  readonly canAdjust = computed(() => {
    const s = this.invoice()?.status;
    return s && s !== 'DRAFT' && s !== 'VOID';
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.load(id);
  }

  load(id: string): void {
    this.loading.set(true);
    this.api.get(id).subscribe({
      next: d => { this.invoice.set(d); this.loading.set(false); },
      error: () => {
        this.loading.set(false);
        this.snack.open('Failed to load invoice', 'Close', { duration: 4000 });
      },
    });
  }

  refresh(): void {
    const i = this.invoice();
    if (i) this.load(i.oid);
  }

  onSend(): void {
    const i = this.invoice();
    if (!i) return;
    this.api.send(i.oid).subscribe({
      next: updated => {
        this.invoice.set(updated);
        this.snack.open(`${i.invoiceNumber} sent`, 'OK', { duration: 3000 });
      },
      error: err => this.snack.open(err?.error?.message ?? 'Send failed', 'Close', { duration: 5000 }),
    });
  }

  onResend(): void {
    const i = this.invoice();
    if (!i) return;
    this.api.resend(i.oid).subscribe({
      next: updated => { this.invoice.set(updated); this.snack.open('Resent', 'OK', { duration: 3000 }); },
      error: err => this.snack.open(err?.error?.message ?? 'Resend failed', 'Close', { duration: 5000 }),
    });
  }

  onRecordPayment(): void {
    const i = this.invoice();
    if (!i) return;
    this.dialog.open(RecordPaymentDialogComponent, {
      width: '560px',
      data: { invoice: i },
    }).afterClosed().subscribe(updated => {
      if (updated) {
        this.invoice.set(updated);
        this.snack.open('Payment recorded', 'OK', { duration: 3000 });
      }
    });
  }

  onReversePayment(paymentId: string): void {
    const i = this.invoice();
    if (!i) return;
    const reason = prompt('Reversal reason:');
    if (!reason) return;
    this.api.reversePayment(i.oid, paymentId, { reason }).subscribe({
      next: updated => { this.invoice.set(updated); this.snack.open('Payment reversed', 'OK', { duration: 3000 }); },
      error: err => this.snack.open(err?.error?.message ?? 'Reversal failed', 'Close', { duration: 5000 }),
    });
  }

  onRecordRefund(): void {
    const i = this.invoice();
    if (!i) return;
    this.dialog.open(RecordRefundDialogComponent, {
      width: '560px',
      data: { invoice: i },
    }).afterClosed().subscribe(updated => {
      if (updated) {
        this.invoice.set(updated);
        this.snack.open('Refund recorded', 'OK', { duration: 3000 });
      }
    });
  }

  onReverseRefund(refundId: string): void {
    const i = this.invoice();
    if (!i) return;
    const reason = prompt('Reversal reason:');
    if (!reason) return;
    this.api.reverseRefund(i.oid, refundId, { reason }).subscribe({
      next: updated => { this.invoice.set(updated); this.snack.open('Refund reversed', 'OK', { duration: 3000 }); },
      error: err => this.snack.open(err?.error?.message ?? 'Reversal failed', 'Close', { duration: 5000 }),
    });
  }

  onAddAdjustment(): void {
    const i = this.invoice();
    if (!i) return;
    this.dialog.open(AddAdjustmentDialogComponent, {
      width: '520px',
      data: { invoice: i },
    }).afterClosed().subscribe(updated => {
      if (updated) {
        this.invoice.set(updated);
        this.snack.open('Adjustment added', 'OK', { duration: 3000 });
      }
    });
  }

  onEdit(): void {
    const i = this.invoice();
    if (!i) return;
    this.dialog.open(EditInvoiceDialogComponent, {
      width: '560px',
      data: { invoice: i },
    }).afterClosed().subscribe(updated => {
      if (updated) {
        this.invoice.set(updated);
        this.snack.open('Invoice updated', 'OK', { duration: 3000 });
      }
    });
  }

  onVoid(): void {
    const i = this.invoice();
    if (!i) return;
    this.dialog.open(VoidInvoiceDialogComponent, {
      width: '480px',
      data: { invoice: i },
    }).afterClosed().subscribe(updated => {
      if (updated) {
        this.invoice.set(updated);
        this.snack.open('Invoice voided', 'OK', { duration: 3000 });
      }
    });
  }

  onDelete(): void {
    const i = this.invoice();
    if (!i || !confirm(`Delete draft ${i.invoiceNumber}?`)) return;
    this.api.deleteDraft(i.oid).subscribe({
      next: () => {
        this.snack.open('Draft deleted', 'OK', { duration: 2500 });
        this.router.navigate(['/superadmin/invoicing']);
      },
      error: err => this.snack.open(err?.error?.message ?? 'Delete failed', 'Close', { duration: 5000 }),
    });
  }

  formatPeriod(ymd: string): string {
    if (!ymd) return '';
    const d = new Date(ymd);
    return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }
}
