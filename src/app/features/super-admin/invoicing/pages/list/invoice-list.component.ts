import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvoicingService } from '../../services/invoicing.service';
import { InvoiceStatus, InvoiceSummary, StatusCounts } from '../../models/invoicing.model';
import { CreateInvoiceDialogComponent } from '../../dialogs/create-invoice/create-invoice-dialog.component';
import { BatchGenerateDialogComponent } from '../../dialogs/batch-generate/batch-generate-dialog.component';

const STATUS_LABEL: Record<InvoiceStatus, string> = {
  DRAFT: 'Draft', SENT: 'Sent', PARTIAL: 'Partial',
  PAID: 'Paid', OVERDUE: 'Overdue', REFUNDED: 'Refunded', VOID: 'Void',
};
const STATUS_TONE: Record<InvoiceStatus, string> = {
  DRAFT: 'grey', SENT: 'blue', PARTIAL: 'amber',
  PAID: 'green', OVERDUE: 'red', REFUNDED: 'purple', VOID: 'black',
};

@Component({
  selector: 'vy-invoice-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule, DatePipe, DecimalPipe, RouterLink,
    MatButtonModule, MatIconModule, MatMenuModule, MatFormFieldModule,
    MatSelectModule, MatInputModule, MatPaginatorModule, MatTableModule,
    MatProgressSpinnerModule, MatTooltipModule,
  ],
  templateUrl: './invoice-list.component.html',
  styleUrl: './invoice-list.component.scss',
})
export class InvoiceListComponent implements OnInit {
  private readonly api = inject(InvoicingService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly statuses: InvoiceStatus[] = ['DRAFT','SENT','PARTIAL','PAID','OVERDUE','REFUNDED','VOID'];
  readonly statusLabel = (s: InvoiceStatus) => STATUS_LABEL[s];
  readonly statusTone = (s: InvoiceStatus) => STATUS_TONE[s];

  readonly displayedColumns = ['number','tenant','period','total','status','due','actions'];

  loading = signal(false);
  rows = signal<InvoiceSummary[]>([]);
  totalElements = signal(0);
  pageIndex = signal(0);
  pageSize = signal(25);

  filterStatus = signal<InvoiceStatus | ''>('');
  filterSearch = signal<string>('');

  stats = signal<StatusCounts | null>(null);
  readonly overdueBadge = computed(() => this.stats()?.overdue ?? 0);

  ngOnInit(): void {
    this.load();
    this.loadStats();
  }

  load(): void {
    this.loading.set(true);
    this.api.list(
      { page: this.pageIndex(), size: this.pageSize() },
      {
        status: (this.filterStatus() || undefined) as InvoiceStatus | undefined,
        search: this.filterSearch() || undefined,
      },
    ).subscribe({
      next: p => {
        this.rows.set(p.content);
        this.totalElements.set(p.totalElements);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.snack.open('Failed to load invoices', 'Close', { duration: 4000 });
      },
    });
  }

  private loadStats(): void {
    this.api.stats().subscribe({
      next: s => this.stats.set(s),
      error: () => {},
    });
  }

  onPage(e: PageEvent): void {
    this.pageIndex.set(e.pageIndex);
    this.pageSize.set(e.pageSize);
    this.load();
  }

  openCreate(): void {
    const ref = this.dialog.open(CreateInvoiceDialogComponent, {
      width: '680px',
    });
    ref.afterClosed().subscribe(created => {
      if (created) {
        this.snack.open('Draft invoice created', 'OK', { duration: 3000 });
        this.load();
        this.loadStats();
      }
    });
  }

  /** Scope §19.6 — opens the batch-generate dialog. Reloads list + stats on close. */
  openBatchGenerate(): void {
    const ref = this.dialog.open(BatchGenerateDialogComponent, {
      width: '900px',
      maxWidth: '95vw',
    });
    ref.afterClosed().subscribe(created => {
      if (created) {
        this.load();
        this.loadStats();
      }
    });
  }

  /**
   * Scope §19.5 — download the filtered invoice list as CSV. Built via an
   * authenticated HttpClient request so the auth interceptor can attach the
   * Bearer token (a plain {@code <a download>} would bypass it).
   */
  exportCsv(): void {
    const filters = {
      status: (this.filterStatus() || undefined) as InvoiceStatus | undefined,
      search: this.filterSearch() || undefined,
    };
    this.api.exportCsv(filters).subscribe({
      next: blob => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        const today = new Date().toISOString().slice(0, 10);
        a.href = url;
        a.download = `invoices-${today}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      },
      error: err => {
        this.snack.open(err?.error?.message ?? 'Export failed', 'Close', { duration: 4000 });
      },
    });
  }

  clearFilters(): void {
    this.filterStatus.set('');
    this.filterSearch.set('');
    this.pageIndex.set(0);
    this.load();
  }

  openDetail(row: InvoiceSummary): void {
    this.router.navigate(['/superadmin/invoicing', row.oid]);
  }

  formatPeriod(ymd: string): string {
    if (!ymd) return '';
    const d = new Date(ymd);
    return d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
  }
}
