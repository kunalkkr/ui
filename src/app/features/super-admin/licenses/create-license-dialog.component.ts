import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { SuperAdminService } from '../services/super-admin.service';
import { TenantSummary } from '../../../core/models/super-admin.model';
import { LicenseCreateRequest } from '../../../core/models/agent.model';

export interface CreateLicenseDialogData {
  preselectedTenantId?: string;
}

interface PlanOption { code: string; label: string; defaultSeats: number; description: string; }

@Component({
  selector: 'vy-create-license-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatButtonModule, MatIconModule, MatSelectModule, MatFormFieldModule, MatInputModule],
  templateUrl: './create-license-dialog.component.html',
  styleUrl: './create-license-dialog.component.scss',
})
export class CreateLicenseDialogComponent implements OnInit {
  private readonly service = inject(SuperAdminService);
  private readonly ref = inject(MatDialogRef<CreateLicenseDialogComponent>);
  private readonly data = inject<CreateLicenseDialogData>(MAT_DIALOG_DATA);

  readonly plans: PlanOption[] = [
    { code: 'STARTER', label: 'Starter', defaultSeats: 5, description: 'Small teams, basic monitoring' },
    { code: 'PROFESSIONAL', label: 'Professional', defaultSeats: 25, description: 'Full monitoring, on-call, SLA' },
    { code: 'ENTERPRISE', label: 'Enterprise', defaultSeats: 100, description: 'Unlimited scale, SSO, dedicated CSM' },
  ];

  tenants = signal<TenantSummary[]>([]);
  step = signal(1);
  submitting = signal(false);
  error = signal<string | null>(null);

  tenantId = '';
  plan: string = 'PROFESSIONAL';
  maxSeats = 25;
  expiresAt = new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().split('T')[0];
  notes = '';

  readonly tenantName = computed(() => this.tenants().find(t => t.oid === this.tenantId)?.companyName ?? this.tenantId);

  ngOnInit(): void {
    if (this.data?.preselectedTenantId) this.tenantId = this.data.preselectedTenantId;
    this.service.getTenants({ page: 0, size: 500 }).subscribe({
      next: res => this.tenants.set(res.content),
      error: () => {},
    });
  }

  canAdvance(): boolean {
    if (this.step() === 1) return !!this.tenantId;
    if (this.step() === 2) return !!this.plan;
    if (this.step() === 3) return this.maxSeats > 0 && !!this.expiresAt;
    return true;
  }

  next(): void { if (this.canAdvance()) this.step.update(s => s + 1); }
  prev(): void { this.step.update(s => Math.max(1, s - 1)); }
  cancel(): void { this.ref.close(); }

  submit(): void {
    this.submitting.set(true);
    this.error.set(null);
    const body: LicenseCreateRequest = {
      tenantId: this.tenantId,
      plan: this.plan,
      maxSeats: this.maxSeats,
      expiresAt: new Date(this.expiresAt).toISOString(),
      notes: this.notes || undefined,
    };
    this.service.createLicense(body).subscribe({
      next: res => { this.ref.close(res); },
      error: err => { this.submitting.set(false); this.error.set(err?.error?.message ?? 'Failed to create license'); },
    });
  }
}
