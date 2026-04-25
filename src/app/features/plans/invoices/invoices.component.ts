import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { PageRequest, PageResponse } from '../../../core/models';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

/** Mirror of backend InvoiceSummaryDto. */
interface TenantInvoice {
  oid: string;
  invoiceNumber: string;
  periodMonth: string;
  currency: string;
  totalDue: number;
  totalPaid: number;
  totalRefunded: number;
  remainingDue: number;
  status: 'DRAFT' | 'SENT' | 'PARTIAL' | 'PAID' | 'OVERDUE' | 'REFUNDED' | 'VOID';
  issuedAt: string;
  dueAt?: string | null;
  paidAt?: string | null;
}

@Component({
  selector: 'vy-plans-invoices',
  standalone: true,
  imports: [
    CommonModule, DatePipe, DecimalPipe, RouterLink,
    MatButtonModule, MatIconModule, MatProgressSpinnerModule,
    EmptyStateComponent,
  ],
  templateUrl: './invoices.component.html',
  styleUrl: './invoices.component.scss',
})
export class InvoicesComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly snack = inject(MatSnackBar);

  rows = signal<TenantInvoice[]>([]);
  loading = signal(true);
  /** Per-row download in-flight flag, keyed by invoice oid. */
  downloading = signal<Set<string>>(new Set());

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.listMyInvoices({ page: 0, size: 50 }).subscribe({
      next: p => {
        // Hide DRAFT — tenants should never see drafts.
        this.rows.set(p.content.filter(r => r.status !== 'DRAFT'));
        this.loading.set(false);
      },
      error: () => { this.rows.set([]); this.loading.set(false); },
    });
  }

  private listMyInvoices(page: PageRequest): Observable<PageResponse<TenantInvoice>> {
    return this.api.getPage<TenantInvoice>('/my/invoices', page);
  }

  monthLabel(ymd: string): string {
    const d = new Date(ymd);
    return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }

  isDownloading(id: string): boolean {
    return this.downloading().has(id);
  }

  /**
   * Download the PDF through the authenticated HttpClient so the Bearer token
   * is attached (a plain `<a href>` bypasses the interceptor and hits 401/403).
   * Saves the blob directly via a programmatic anchor click.
   */
  downloadPdf(row: TenantInvoice): void {
    if (this.isDownloading(row.oid)) return;
    this.markDownloading(row.oid, true);
    this.api.downloadBlob(`/my/invoices/${row.oid}/pdf`).subscribe({
      next: blob => {
        this.saveBlob(blob, `${row.invoiceNumber}.pdf`);
        this.markDownloading(row.oid, false);
      },
      error: err => {
        this.markDownloading(row.oid, false);
        this.snack.open(
          err?.status === 403 || err?.status === 401
            ? 'Not authorised to download this invoice'
            : 'Download failed — please try again',
          'Close',
          { duration: 4000 });
      },
    });
  }

  private markDownloading(id: string, active: boolean): void {
    this.downloading.update(set => {
      const next = new Set(set);
      if (active) next.add(id); else next.delete(id);
      return next;
    });
  }

  private saveBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    // Revoke after a short tick so Chrome can finalize the save.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  statusTone(s: TenantInvoice['status']): string {
    switch (s) {
      case 'PAID': return 'green';
      case 'PARTIAL': return 'amber';
      case 'OVERDUE': return 'red';
      case 'REFUNDED': return 'purple';
      case 'VOID': return 'black';
      default: return 'blue';
    }
  }
}
