import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SuperAdminService } from '../services/super-admin.service';
import { TokenService } from '../../../core/token/token.service';
import { SaPermission } from '../../../core/models/enums.model';
import { LicenseResponse, LicenseSeatResponse } from '../../../core/models/agent.model';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { CreateLicenseDialogComponent } from './create-license-dialog.component';

type StatusFilter = 'all' | 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' | 'REVOKED';

@Component({
  selector: 'vy-license-management',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatButtonModule, MatIconModule, MatMenuModule, MatTooltipModule,
    MatProgressSpinnerModule, MatSnackBarModule,
    PageHeaderComponent, EmptyStateComponent,
  ],
  templateUrl: './license-management.component.html',
  styleUrl: './license-management.component.scss',
})
export class LicenseManagementComponent implements OnInit {
  private readonly service = inject(SuperAdminService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  readonly tokenService = inject(TokenService);
  readonly SaPermission = SaPermission;

  licenses = signal<LicenseResponse[]>([]);
  loading = signal(true);
  searchTerm = '';
  statusFilter = signal<StatusFilter>('all');

  // Seat drawer
  expandedLicense = signal<LicenseResponse | null>(null);
  expandedSeats = signal<LicenseSeatResponse[]>([]);
  expandedLoading = signal(false);

  readonly filtered = computed(() => {
    const s = this.statusFilter();
    const q = this.searchTerm.trim().toLowerCase();
    return this.licenses().filter(l => {
      if (s !== 'all' && l.status !== s) return false;
      if (q) {
        const hay = `${l.licenseKey} ${l.plan}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  readonly counts = computed(() => {
    const all = this.licenses();
    return {
      all: all.length,
      ACTIVE: all.filter(l => l.status === 'ACTIVE').length,
      EXPIRED: all.filter(l => l.status === 'EXPIRED').length,
      SUSPENDED: all.filter(l => l.status === 'SUSPENDED').length,
      REVOKED: all.filter(l => l.status === 'REVOKED').length,
    };
  });

  ngOnInit(): void { this.loadLicenses(); }

  loadLicenses(): void {
    this.loading.set(true);
    this.service.getLicenses().subscribe({
      next: data => { this.licenses.set(data); this.loading.set(false); },
      error: () => { this.loading.set(false); this.snackBar.open('Failed to load licenses', 'Close', { duration: 3000 }); },
    });
  }

  openCreate(): void {
    this.dialog.open(CreateLicenseDialogComponent, { data: {} }).afterClosed().subscribe(res => {
      if (!res) return;
      this.loadLicenses();
      navigator.clipboard.writeText(res.licenseKey).catch(() => {});
      this.snackBar.open('License issued — key copied to clipboard', 'Close', { duration: 4000 });
    });
  }

  suspend(l: LicenseResponse): void {
    this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Suspend license', message: 'Suspend this license? Agents will stop checking in until you reactivate.', confirmLabel: 'Suspend', warn: true },
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.service.suspendLicense(l.oid).subscribe({
        next: () => { this.loadLicenses(); this.snackBar.open('License suspended', 'Close', { duration: 2500 }); },
        error: () => this.snackBar.open('Failed to suspend license', 'Close', { duration: 3000 }),
      });
    });
  }

  reactivate(l: LicenseResponse): void {
    this.service.reactivateLicense(l.oid).subscribe({
      next: () => { this.loadLicenses(); this.snackBar.open('License reactivated', 'Close', { duration: 2500 }); },
      error: () => this.snackBar.open('Failed to reactivate license', 'Close', { duration: 3000 }),
    });
  }

  revoke(l: LicenseResponse): void {
    this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Revoke license', message: 'This permanently revokes the license and releases all seats. Agents will need a new key to rejoin. Continue?', confirmLabel: 'Revoke', warn: true },
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.service.revokeLicense(l.oid).subscribe({
        next: () => { this.loadLicenses(); this.snackBar.open('License revoked', 'Close', { duration: 2500 }); },
        error: () => this.snackBar.open('Failed to revoke license', 'Close', { duration: 3000 }),
      });
    });
  }

  openSeats(l: LicenseResponse): void {
    if (this.expandedLicense()?.oid === l.oid) { this.closeSeats(); return; }
    this.expandedLicense.set(l);
    this.expandedLoading.set(true);
    this.expandedSeats.set([]);
    this.service.getLicenseSeats(l.oid).subscribe({
      next: seats => { this.expandedSeats.set(seats); this.expandedLoading.set(false); },
      error: () => { this.expandedLoading.set(false); this.snackBar.open('Failed to load seats', 'Close', { duration: 3000 }); },
    });
  }

  closeSeats(): void { this.expandedLicense.set(null); this.expandedSeats.set([]); }

  releaseSeat(seat: LicenseSeatResponse): void {
    this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Release seat', message: `Release the seat held by ${seat.hostname}? The agent will need to re-register.`, confirmLabel: 'Release', warn: true },
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.service.releaseSeat(seat.oid).subscribe({
        next: () => {
          const l = this.expandedLicense();
          if (l) this.service.getLicenseSeats(l.oid).subscribe(s => this.expandedSeats.set(s));
          this.loadLicenses();
          this.snackBar.open('Seat released', 'Close', { duration: 2000 });
        },
        error: () => this.snackBar.open('Failed to release seat', 'Close', { duration: 3000 }),
      });
    });
  }

  copyKey(key: string): void {
    navigator.clipboard.writeText(key).catch(() => {});
    this.snackBar.open('License key copied', 'Close', { duration: 1500 });
  }

  statusClass(s: string): string {
    switch (s) {
      case 'ACTIVE': return 'chip-success';
      case 'EXPIRED': return 'chip-danger';
      case 'SUSPENDED': return 'chip-warn';
      case 'REVOKED': return 'chip-danger';
      default: return 'chip-muted';
    }
  }

  seatPct(l: LicenseResponse): number {
    if (!l.maxSeats) return 0;
    return Math.round((l.usedSeats / l.maxSeats) * 100);
  }

  daysUntilExpiry(iso: string): number {
    const d = Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
    return d;
  }
}
