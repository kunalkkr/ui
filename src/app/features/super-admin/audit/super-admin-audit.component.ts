import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SuperAdminService } from '../services/super-admin.service';
import { SuperAdminAuditLog } from '../../../core/models/super-admin.model';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'vy-super-admin-audit',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule,
    MatPaginatorModule, MatTooltipModule, MatProgressSpinnerModule, MatSnackBarModule,
    PageHeaderComponent, EmptyStateComponent,
  ],
  templateUrl: './super-admin-audit.component.html',
  styleUrl: './super-admin-audit.component.scss',
})
export class SuperAdminAuditComponent implements OnInit {
  private readonly service = inject(SuperAdminService);
  private readonly snackBar = inject(MatSnackBar);

  logs = signal<SuperAdminAuditLog[]>([]);
  totalElements = signal(0);
  loading = signal(true);
  tenantFilter = '';
  actionFilter = '';
  page = 0;
  pageSize = 20;
  expanded = signal<string | null>(null);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.service
      .getAuditLogs({ page: this.page, size: this.pageSize }, this.tenantFilter || undefined, this.actionFilter || undefined)
      .subscribe({
        next: res => { this.logs.set(res.content); this.totalElements.set(res.totalElements); this.loading.set(false); },
        error: () => { this.loading.set(false); this.snackBar.open('Failed to load audit logs', 'Close', { duration: 3000 }); },
      });
  }

  applyFilters(): void { this.page = 0; this.load(); }
  clearFilters(): void { this.tenantFilter = ''; this.actionFilter = ''; this.applyFilters(); }

  onPage(e: PageEvent): void { this.page = e.pageIndex; this.pageSize = e.pageSize; this.load(); }

  toggleExpand(id: string): void { this.expanded.set(this.expanded() === id ? null : id); }

  actionClass(action: string): string {
    const a = (action || '').toUpperCase();
    if (a.includes('DELETE') || a.includes('REVOKE') || a.includes('SUSPEND') || a.includes('DEACTIVATE')) return 'chip-danger';
    if (a.includes('UPDATE') || a.includes('RENEW') || a.includes('REACTIVATE')) return 'chip-warn';
    if (a.includes('CREATE') || a.includes('ISSUE')) return 'chip-info';
    return 'chip-muted';
  }

  formatDetails(details: Record<string, unknown> | null): string {
    if (!details || Object.keys(details).length === 0) return '—';
    try { return JSON.stringify(details, null, 2); } catch { return String(details); }
  }
}
