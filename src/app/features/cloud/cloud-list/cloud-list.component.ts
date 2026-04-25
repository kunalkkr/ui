import { Component, inject, OnInit, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { CloudProviderIconComponent } from '../../../shared/components/cloud-provider-icon/cloud-provider-icon.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { BackfillProgressComponent } from '../backfill-progress/backfill-progress.component';
import { RelativeTimePipe } from '../../../shared/pipes/relative-time.pipe';
import { CloudService } from '../services/cloud.service';
import { ToastService } from '../../../core/services/toast.service';
import { CloudAccount } from '../../../core/models';
import { CloudConnectDialogComponent } from '../cloud-connect-dialog/cloud-connect-dialog.component';
import { BackfillDialogComponent, BackfillDialogData } from '../backfill-dialog/backfill-dialog.component';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { Permission } from '../../../core/models/enums.model';
import { LicenseStore } from '../../../core/license/license.store';

@Component({
  selector: 'vy-cloud-list',
  standalone: true,
  imports: [
    CommonModule, RouterLink,
    MatTableModule, MatPaginatorModule, MatButtonModule, MatIconModule, MatTooltipModule,
    PageHeaderComponent, StatusBadgeComponent, CloudProviderIconComponent, EmptyStateComponent,
    BackfillProgressComponent, RelativeTimePipe, HasPermissionDirective,
  ],
  templateUrl: './cloud-list.component.html',
  styleUrl: './cloud-list.component.scss',
})
export class CloudListComponent implements OnInit {
  private readonly cloudService = inject(CloudService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);
  readonly licenseStore = inject(LicenseStore);

  readonly connectPermission = Permission.CLOUD_CONNECT;
  readonly deletePermission = Permission.CLOUD_REMOVE;
  readonly backfillPermission = Permission.BILLING_EXPORT;
  displayedColumns = ['provider', 'accountName', 'region', 'status', 'lastSyncAt', 'actions'];

  /** Tracks accounts that have an active backfill (SYNCING status) */
  syncingAccounts = signal<Set<string>>(new Set());
  dataSource = new MatTableDataSource<CloudAccount>();
  accounts = signal<CloudAccount[]>([]);
  totalElements = signal(0);
  loading = signal(true);


  @ViewChild(MatPaginator) paginator!: MatPaginator;

  ngOnInit(): void { this.loadAccounts(0, 10); }

  onPage(event: PageEvent): void { this.loadAccounts(event.pageIndex, event.pageSize); }

  openConnectDialog(): void {
    const dialogRef = this.dialog.open(CloudConnectDialogComponent, { width: '560px' });
    dialogRef.afterClosed().subscribe(result => {
      if (result) this.loadAccounts(0, 10);
    });
  }

  openBackfillDialog(account: CloudAccount): void {
    const data: BackfillDialogData = {
      accountId: account.oid,
      accountName: account.accountName || account.providerName,
      providerName: account.providerName,
    };
    const dialogRef = this.dialog.open(BackfillDialogComponent, { width: '480px', data });
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.syncingAccounts.update(set => new Set(set).add(account.oid));
        this.loadAccounts(0, 10);
      }
    });
  }

  deleteAccount(account: CloudAccount): void {
    const data: ConfirmDialogData = {
      title: 'Delete Cloud Account',
      message: `Are you sure you want to delete "${account.accountName || account.providerName}"? This will remove all associated credentials and billing data. This action cannot be undone.`,
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      warn: true,
    };
    this.dialog.open(ConfirmDialogComponent, { width: '420px', data })
      .afterClosed()
      .subscribe(confirmed => {
        if (confirmed) {
          this.cloudService.deleteAccount(account.oid).subscribe({
            next: () => {
              this.toast.success('Cloud account deleted');
              this.loadAccounts(0, 10);
            },
            error: (err) => {
              this.toast.error(err?.error?.message || 'Failed to delete account');
            },
          });
        }
      });
  }

  isSyncing(account: CloudAccount): boolean {
    return account.statusName === 'SYNCING' || this.syncingAccounts().has(account.oid);
  }

  private loadAccounts(page: number, size: number): void {
    this.loading.set(true);
    this.cloudService.getAccounts({ page, size }).subscribe({
      next: res => {
        this.accounts.set(res.content);
        this.dataSource.data = res.content;
        this.totalElements.set(res.totalElements);
        this.loading.set(false);
      },
      error: () => {
        this.toast.error('Failed to load cloud accounts');
        this.loading.set(false);
      },
    });
  }
}
