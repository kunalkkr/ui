import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { InvoicingService } from '../../services/invoicing.service';
import { SuperAdminService } from '../../../services/super-admin.service';
import { TenantSummary } from '../../../../../core/models/super-admin.model';
import { CreateDraftRequest } from '../../models/invoicing.model';

@Component({
  selector: 'vy-create-invoice-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatButtonModule, MatDialogModule,
    MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule,
    MatAutocompleteModule, MatProgressSpinnerModule,
  ],
  template: `
    <div class="ci">
      <h2 class="ci__title">Create invoice</h2>
      <p class="ci__sub">Select tenant and period — fields populate from the latest snapshot. Every line is editable.</p>

      <div class="ci__row">
        <mat-form-field appearance="outline" class="ci__f ci__f--wide">
          <mat-label>Tenant</mat-label>
          <input matInput
                 [matAutocomplete]="auto"
                 [(ngModel)]="tenantSearch"
                 (ngModelChange)="onTenantSearch($event)" />
          <mat-autocomplete #auto="matAutocomplete" (optionSelected)="onTenantPicked($event.option.value)"
                            [displayWith]="displayTenant.bind(this)">
            @for (t of tenants(); track t.oid) {
              <mat-option [value]="t">{{ t.companyName }}</mat-option>
            }
          </mat-autocomplete>
        </mat-form-field>

        <mat-form-field appearance="outline" class="ci__f">
          <mat-label>Period</mat-label>
          <mat-select [(ngModel)]="periodYearMonth">
            @for (p of periodOptions(); track p.value) {
              <mat-option [value]="p.value">{{ p.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </div>

      <div class="ci__row">
        <mat-form-field appearance="outline" class="ci__f">
          <mat-label>Cloud subtotal</mat-label>
          <input matInput type="number" [(ngModel)]="form.cloudSubtotal" placeholder="auto" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="ci__f">
          <mat-label>Discount %</mat-label>
          <input matInput type="number" [(ngModel)]="form.discountPercent" placeholder="auto" />
        </mat-form-field>
      </div>

      <div class="ci__row">
        <mat-form-field appearance="outline" class="ci__f">
          <mat-label>Subscription plan</mat-label>
          <input matInput [(ngModel)]="form.subscriptionPlan" placeholder="auto from license" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="ci__f">
          <mat-label>Subscription fee</mat-label>
          <input matInput type="number" [(ngModel)]="form.subscriptionFee" placeholder="auto" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="ci__f">
          <mat-label>FX rate to INR</mat-label>
          <input matInput type="number" [(ngModel)]="form.fxRateToInr" placeholder="optional — for ₹≈" />
        </mat-form-field>
      </div>

      <mat-form-field appearance="outline" class="ci__full">
        <mat-label>Internal notes (optional)</mat-label>
        <textarea matInput rows="2" [(ngModel)]="form.notes"></textarea>
      </mat-form-field>

      <p class="ci__hint">
        Fields left blank will be auto-populated: cloud usage from <code>billing_daily_cache</code>,
        partner discount from the tenant's active discount record, subscription from <code>plan_prices</code>,
        tax from active <code>tax_rates</code>.
      </p>

      <div class="ci__actions">
        <button mat-button (click)="close()">Cancel</button>
        <button mat-flat-button color="primary" (click)="submit()"
                [disabled]="!selectedTenantId() || submitting()">
          @if (submitting()) {
            <mat-progress-spinner mode="indeterminate" diameter="18" />
            Creating…
          } @else {
            <ng-container>Create draft</ng-container>
          }
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .ci { padding: 20px 22px; min-width: 620px; max-width: 720px; display: flex; flex-direction: column; gap: 12px; }
    .ci__title { margin: 0; font-size: 18px; font-weight: 700; color: var(--vy-text-primary); }
    .ci__sub { margin: 2px 0 10px; font-size: 12.5px; color: var(--vy-text-secondary); }
    .ci__row { display: flex; gap: 10px; }
    .ci__f { flex: 1; min-width: 0; }
    .ci__f--wide { flex: 2; }
    .ci__full { width: 100%; }
    .ci__hint { font-size: 11.5px; color: var(--vy-text-muted); margin: 4px 0 0; line-height: 1.5; }
    .ci__hint code { background: var(--vy-bg-elevated); padding: 1px 6px; border-radius: 4px; font-size: 11px; }
    .ci__actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 12px; }
    @media (max-width: 720px) {
      .ci { min-width: auto; width: 100%; }
      .ci__row { flex-direction: column; }
    }
  `],
})
export class CreateInvoiceDialogComponent implements OnInit {
  private readonly api = inject(InvoicingService);
  private readonly saApi = inject(SuperAdminService);
  private readonly dialogRef = inject(MatDialogRef<CreateInvoiceDialogComponent>);
  private readonly snack = inject(MatSnackBar);

  tenants = signal<TenantSummary[]>([]);
  submitting = signal(false);
  readonly selectedTenantId = signal<string | null>(null);

  tenantSearch = '';
  periodYearMonth = this.currentPeriodKey(-1); // default to previous month

  form: Partial<CreateDraftRequest> = {};

  ngOnInit(): void {
    // Prime dropdown with empty search.
    this.saApi.getTenants({ page: 0, size: 20 }).subscribe({
      next: res => this.tenants.set(res.content),
      error: () => {},
    });
  }

  onTenantSearch(value: string | TenantSummary): void {
    // `value` is string while typing, TenantSummary after pick.
    if (typeof value !== 'string') return;
    this.saApi.getTenants({ page: 0, size: 20 }, value).subscribe({
      next: res => this.tenants.set(res.content),
      error: () => {},
    });
  }

  onTenantPicked(t: TenantSummary): void {
    this.selectedTenantId.set(t.oid);
    this.tenantSearch = t.companyName;
  }

  displayTenant(t: TenantSummary | null): string {
    return t?.companyName ?? '';
  }

  periodOptions(): { value: string; label: string }[] {
    // Past 6 months + next 1 month.
    const out: { value: string; label: string }[] = [];
    const now = new Date();
    for (let offset = -6; offset <= 1; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
      const label = d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
      out.push({ value, label });
    }
    return out.reverse();
  }

  submit(): void {
    const tenantId = this.selectedTenantId();
    if (!tenantId || !this.periodYearMonth) return;
    this.submitting.set(true);
    const req: CreateDraftRequest = {
      tenantId,
      periodMonth: this.periodYearMonth,
      cloudSubtotal: this.form.cloudSubtotal ?? null,
      discountPercent: this.form.discountPercent ?? null,
      subscriptionPlan: this.form.subscriptionPlan || null,
      subscriptionFee: this.form.subscriptionFee ?? null,
      fxRateToInr: this.form.fxRateToInr ?? null,
      notes: this.form.notes || null,
    };
    this.api.createDraft(req).subscribe({
      next: created => {
        this.submitting.set(false);
        this.dialogRef.close(created);
      },
      error: err => {
        this.submitting.set(false);
        this.snack.open(err?.error?.message ?? 'Failed to create invoice', 'Close', { duration: 5000 });
      },
    });
  }

  close(): void {
    this.dialogRef.close();
  }

  private currentPeriodKey(offsetMonths: number): string {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + offsetMonths);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  }
}
