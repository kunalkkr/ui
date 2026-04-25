import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SuperAdminService } from '../services/super-admin.service';
import { TokenService } from '../../../core/token/token.service';
import { SaPermission } from '../../../core/models/enums.model';
import { TenantDetail } from '../../../core/models/super-admin.model';
import { TenantDiscountResponse } from '../../../core/models/billing.model';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DiscountDialogComponent, DiscountDialogData } from './discount-dialog.component';

@Component({
  selector: 'vy-tenant-detail',
  standalone: true,
  imports: [
    CommonModule, RouterLink,
    MatButtonModule, MatIconModule, MatTabsModule, MatMenuModule, MatTooltipModule,
    MatProgressSpinnerModule, MatSnackBarModule,
  ],
  templateUrl: './tenant-detail.component.html',
  styleUrl: './tenant-detail.component.scss',
})
export class TenantDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(SuperAdminService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  readonly tokenService = inject(TokenService);
  readonly SaPermission = SaPermission;

  tenant = signal<TenantDetail | null>(null);
  loading = signal(true);
  currentDiscount = signal<TenantDiscountResponse | null>(null);
  discountHistory = signal<TenantDiscountResponse[]>([]);
  activeTab = signal<'overview' | 'discount' | 'activity'>('overview');

  ngOnInit(): void { this.loadTenant(); }

  setTab(t: 'overview' | 'discount' | 'activity'): void { this.activeTab.set(t); }

  private loadTenant(): void {
    const id = this.route.snapshot.paramMap.get('tenantId')!;
    this.loading.set(true);
    this.service.getTenant(id).subscribe({
      next: t => { this.tenant.set(t); this.loading.set(false); },
      error: () => { this.loading.set(false); this.snackBar.open('Failed to load tenant', 'Close', { duration: 3000 }); },
    });
    this.loadDiscounts();
  }

  private loadDiscounts(): void {
    const id = this.route.snapshot.paramMap.get('tenantId')!;
    this.service.getCurrentDiscount(id).subscribe({
      next: d => this.currentDiscount.set(d),
      error: () => this.currentDiscount.set(null),
    });
    this.service.getDiscountHistory(id).subscribe({
      next: h => this.discountHistory.set(h),
      error: () => this.discountHistory.set([]),
    });
  }

  viewAsTenant(): void {
    const t = this.tenant();
    if (!t) return;
    this.tokenService.setImpersonateTenant(t.oid);
    this.router.navigate(['/dashboard']);
  }

  suspend(): void {
    const t = this.tenant();
    if (!t) return;
    this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Suspend tenant', message: `Suspend ${t.companyName}? All logins will be disabled.`, confirmLabel: 'Suspend', warn: true },
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.service.suspendTenant(t.oid).subscribe({
        next: () => { this.snackBar.open('Tenant suspended', 'Close', { duration: 2500 }); this.loadTenant(); },
        error: () => this.snackBar.open('Failed to suspend tenant', 'Close', { duration: 3000 }),
      });
    });
  }

  reactivate(): void {
    const t = this.tenant();
    if (!t) return;
    this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Reactivate tenant', message: `Re-enable logins for ${t.companyName}?`, confirmLabel: 'Reactivate' },
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.service.reactivateTenant(t.oid).subscribe({
        next: () => { this.snackBar.open('Tenant reactivated', 'Close', { duration: 2500 }); this.loadTenant(); },
        error: () => this.snackBar.open('Failed to reactivate tenant', 'Close', { duration: 3000 }),
      });
    });
  }

  openDiscountDialog(): void {
    const t = this.tenant();
    if (!t) return;
    const data: DiscountDialogData = {
      tenantName: t.companyName,
      currentPercent: this.currentDiscount()?.discountPercent ?? null,
    };
    this.dialog.open(DiscountDialogComponent, { data }).afterClosed().subscribe(body => {
      if (!body) return;
      this.service.createDiscount(t.oid, body).subscribe({
        next: () => { this.snackBar.open('Discount updated', 'Close', { duration: 2500 }); this.loadDiscounts(); },
        error: err => this.snackBar.open(err?.error?.message ?? 'Failed to update discount', 'Close', { duration: 4000 }),
      });
    });
  }

  deleteFutureDiscount(d: TenantDiscountResponse): void {
    const t = this.tenant();
    if (!t) return;
    this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Remove discount', message: `Remove the ${d.discountPercent}% discount scheduled for ${d.effectiveFrom}?`, confirmLabel: 'Remove', warn: true },
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.service.deleteDiscount(t.oid, d.oid).subscribe({
        next: () => { this.snackBar.open('Discount removed', 'Close', { duration: 2500 }); this.loadDiscounts(); },
        error: err => this.snackBar.open(err?.error?.message ?? 'Failed', 'Close', { duration: 4000 }),
      });
    });
  }

  isFutureDiscount(d: TenantDiscountResponse): boolean {
    return new Date(d.effectiveFrom) > new Date();
  }

  seatUsagePct(t: TenantDetail): number {
    if (!t.maxSeats) return 0;
    return Math.round((t.usedSeats / t.maxSeats) * 100);
  }

  agentOnlinePct(t: TenantDetail): number {
    if (!t.agentCount) return 0;
    return Math.round((t.onlineAgentCount / t.agentCount) * 100);
  }
}
