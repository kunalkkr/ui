import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatChipsModule } from '@angular/material/chips';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog } from '@angular/material/dialog';
import { SuperAdminService } from '../services/super-admin.service';
import { TokenService } from '../../../core/token/token.service';
import { TenantSummary } from '../../../core/models/super-admin.model';
import { SaPermission } from '../../../core/models/enums.model';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

type StatusFilter = 'all' | 'active' | 'suspended';

@Component({
  selector: 'vy-tenant-list',
  standalone: true,
  imports: [
    CommonModule, RouterLink, FormsModule,
    MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule,
    MatChipsModule, MatMenuModule, MatPaginatorModule, MatTableModule,
    MatTooltipModule, MatProgressSpinnerModule, MatSnackBarModule,
    PageHeaderComponent, EmptyStateComponent,
  ],
  templateUrl: './tenant-list.component.html',
  styleUrl: './tenant-list.component.scss',
})
export class TenantListComponent implements OnInit {
  private readonly service = inject(SuperAdminService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  readonly tokenService = inject(TokenService);
  readonly SaPermission = SaPermission;

  tenants = signal<TenantSummary[]>([]);
  totalElements = signal(0);
  loading = signal(true);
  searchTerm = '';
  page = 0;
  pageSize = 20;
  statusFilter = signal<StatusFilter>('all');
  selectedIds = signal<Set<string>>(new Set());

  readonly columns = ['select', 'companyName', 'plan', 'status', 'users', 'agents', 'license', 'actions'];

  readonly filteredTenants = computed(() => {
    const status = this.statusFilter();
    return this.tenants().filter(t => {
      if (status === 'active') return !t.isSuspended;
      if (status === 'suspended') return t.isSuspended;
      return true;
    });
  });

  readonly allOnPageSelected = computed(() => {
    const rows = this.filteredTenants();
    const set = this.selectedIds();
    return rows.length > 0 && rows.every(r => set.has(r.oid));
  });

  readonly someSelected = computed(() => this.selectedIds().size > 0);

  ngOnInit(): void {
    this.loadTenants();
  }

  loadTenants(): void {
    this.loading.set(true);
    this.service.getTenants({ page: this.page, size: this.pageSize }, this.searchTerm || undefined).subscribe({
      next: res => {
        this.tenants.set(res.content);
        this.totalElements.set(res.totalElements);
        this.loading.set(false);
      },
      error: () => { this.loading.set(false); this.snackBar.open('Failed to load tenants', 'Close', { duration: 3000 }); },
    });
  }

  onPage(e: PageEvent): void {
    this.page = e.pageIndex;
    this.pageSize = e.pageSize;
    this.loadTenants();
  }

  onSearch(): void {
    this.page = 0;
    this.loadTenants();
  }

  setStatus(s: StatusFilter): void { this.statusFilter.set(s); }

  toggleSelect(id: string): void {
    const set = new Set(this.selectedIds());
    if (set.has(id)) set.delete(id); else set.add(id);
    this.selectedIds.set(set);
  }

  toggleSelectAll(): void {
    const rows = this.filteredTenants();
    const set = new Set(this.selectedIds());
    if (this.allOnPageSelected()) rows.forEach(r => set.delete(r.oid));
    else rows.forEach(r => set.add(r.oid));
    this.selectedIds.set(set);
  }

  clearSelection(): void { this.selectedIds.set(new Set()); }

  viewAs(t: TenantSummary): void {
    this.tokenService.setImpersonateTenant(t.oid);
    this.router.navigate(['/dashboard']);
  }

  suspendOne(t: TenantSummary): void {
    this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Suspend tenant', message: `Suspend ${t.companyName}? All logins will be disabled.`, confirmLabel: 'Suspend', warn: true },
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.service.suspendTenant(t.oid).subscribe({
        next: () => { this.snackBar.open(`${t.companyName} suspended`, 'Close', { duration: 2500 }); this.loadTenants(); },
        error: () => this.snackBar.open('Failed to suspend tenant', 'Close', { duration: 3000 }),
      });
    });
  }

  reactivateOne(t: TenantSummary): void {
    this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Reactivate tenant', message: `Re-enable logins for ${t.companyName}?`, confirmLabel: 'Reactivate' },
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.service.reactivateTenant(t.oid).subscribe({
        next: () => { this.snackBar.open(`${t.companyName} reactivated`, 'Close', { duration: 2500 }); this.loadTenants(); },
        error: () => this.snackBar.open('Failed to reactivate tenant', 'Close', { duration: 3000 }),
      });
    });
  }

  bulkSuspend(): void {
    const ids = Array.from(this.selectedIds());
    if (ids.length === 0) return;
    this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Suspend selected', message: `Suspend ${ids.length} tenant(s)? All their users will be unable to log in.`, confirmLabel: 'Suspend all', warn: true },
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      let done = 0, failed = 0;
      ids.forEach(id => this.service.suspendTenant(id).subscribe({
        next: () => { if (++done + failed === ids.length) this.afterBulk(done, failed); },
        error: () => { if (done + ++failed === ids.length) this.afterBulk(done, failed); },
      }));
    });
  }

  private afterBulk(done: number, failed: number): void {
    this.snackBar.open(`${done} succeeded · ${failed} failed`, 'Close', { duration: 3000 });
    this.clearSelection();
    this.loadTenants();
  }

  statusChip(t: TenantSummary): { label: string; class: string } {
    if (t.isSuspended) return { label: 'SUSPENDED', class: 'chip-danger' };
    return { label: 'ACTIVE', class: 'chip-success' };
  }

  licenseChip(status: string): string {
    const s = (status || '').toUpperCase();
    if (s === 'ACTIVE') return 'chip-success';
    if (s === 'EXPIRED' || s === 'REVOKED') return 'chip-danger';
    if (s === 'SUSPENDED') return 'chip-warn';
    return 'chip-muted';
  }
}
