import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SuperAdminService } from '../services/super-admin.service';
import { TokenService } from '../../../core/token/token.service';
import { SaPermission, SA_ROLE_LABELS } from '../../../core/models/enums.model';
import { SuperAdminUser } from '../../../core/models/super-admin.model';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { AdminFormDialogComponent } from './admin-form-dialog.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'vy-admin-list',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule, MatIconModule, MatMenuModule, MatTooltipModule,
    MatPaginatorModule, MatProgressSpinnerModule, MatDialogModule, MatSnackBarModule,
    PageHeaderComponent, EmptyStateComponent,
  ],
  templateUrl: './admin-list.component.html',
  styleUrl: './admin-list.component.scss',
})
export class AdminListComponent implements OnInit {
  private readonly service = inject(SuperAdminService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  readonly tokenService = inject(TokenService);

  readonly SaPermission = SaPermission;

  admins = signal<SuperAdminUser[]>([]);
  totalElements = signal(0);
  loading = signal(true);
  page = 0;
  pageSize = 20;

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.service.listAdmins({ page: this.page, size: this.pageSize }).subscribe({
      next: res => { this.admins.set(res.content); this.totalElements.set(res.totalElements); this.loading.set(false); },
      error: () => { this.loading.set(false); this.snackBar.open('Failed to load admins', 'Close', { duration: 3000 }); },
    });
  }

  onPage(e: PageEvent): void { this.page = e.pageIndex; this.pageSize = e.pageSize; this.load(); }

  roleLabel(code: number): string { return SA_ROLE_LABELS[code] ?? 'Unknown'; }

  roleChipClass(code: number): string {
    switch (code) {
      case 0: return 'chip-info';
      case 1: return 'chip-success';
      case 2: return 'chip-warn';
      default: return 'chip-muted';
    }
  }

  initials(name: string): string {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'A';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  openCreate(): void {
    this.dialog.open(AdminFormDialogComponent, {
      width: '720px', maxWidth: '95vw', maxHeight: '90vh',
      data: { mode: 'create' },
    }).afterClosed().subscribe(r => { if (r) this.load(); });
  }

  openEdit(admin: SuperAdminUser): void {
    this.dialog.open(AdminFormDialogComponent, {
      width: '720px', maxWidth: '95vw', maxHeight: '90vh',
      data: { mode: 'edit', admin },
    }).afterClosed().subscribe(r => { if (r) this.load(); });
  }

  deactivate(admin: SuperAdminUser): void {
    this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Deactivate admin', message: `Deactivate ${admin.email}? This revokes their platform access immediately.`, confirmLabel: 'Deactivate', warn: true },
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.service.deactivateAdmin(admin.oid).subscribe({
        next: () => { this.load(); this.snackBar.open('Admin deactivated', 'Close', { duration: 2500 }); },
        error: err => this.snackBar.open(err?.error?.message ?? 'Failed to deactivate', 'Close', { duration: 4000 }),
      });
    });
  }
}
