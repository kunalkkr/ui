import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';

import { SlaService } from '../../../core/services/sla.service';
import { SlaPolicy, SlaWindowType } from '../../../core/models';

interface DialogData {
  serviceOid: string;
  serviceName: string;
  existing?: SlaPolicy;
}

/**
 * Phase 11 Session 7 — create/edit SLA policy dialog.
 */
@Component({
  selector: 'vy-sla-policy-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>
      {{ data.existing ? 'Edit' : 'Add' }} SLA policy — {{ data.serviceName }}
    </h2>
    <mat-dialog-content>
      <form #f="ngForm" class="form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Target uptime (%)</mat-label>
          <input
            matInput
            type="number"
            name="targetPercent"
            min="0"
            max="100"
            step="0.001"
            required
            [(ngModel)]="policy.targetPercent" />
          <mat-hint>e.g. 99.9 for three nines</mat-hint>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Window</mat-label>
          <mat-select name="windowType" required [(ngModel)]="policy.windowType">
            <mat-option value="ROLLING_7_DAYS">Rolling 7 days</mat-option>
            <mat-option value="ROLLING_30_DAYS">Rolling 30 days</mat-option>
            <mat-option value="ROLLING_90_DAYS">Rolling 90 days</mat-option>
            <mat-option value="CALENDAR_MONTH">Calendar month</mat-option>
            <mat-option value="CALENDAR_QUARTER">Calendar quarter</mat-option>
          </mat-select>
        </mat-form-field>

        <div class="alerts-group">
          <p class="group-label">Alerts</p>
          <mat-checkbox name="a20" [(ngModel)]="policy.alertAt20Percent">
            Budget 20% remaining (warning)
          </mat-checkbox>
          <mat-checkbox name="a10" [(ngModel)]="policy.alertAt10Percent">
            Budget 10% remaining (critical)
          </mat-checkbox>
          <mat-checkbox name="brk" [(ngModel)]="policy.alertOnBreach">
            Breach (budget ≤ 0)
          </mat-checkbox>
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="dialogRef.close()" [disabled]="saving()">Cancel</button>
      <button mat-flat-button color="primary" [disabled]="saving()" (click)="save(f)">
        {{ saving() ? 'Saving…' : 'Save' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form { display: flex; flex-direction: column; }
    .full-width { width: 100%; }
    .alerts-group { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
    .group-label { margin: 0 0 4px; font-size: 12px; color: var(--vy-text-muted); }
  `],
})
export class SlaPolicyDialogComponent {
  readonly data: DialogData = inject(MAT_DIALOG_DATA);
  readonly dialogRef = inject<MatDialogRef<SlaPolicyDialogComponent, boolean>>(MatDialogRef);
  private readonly api = inject(SlaService);
  private readonly snackBar = inject(MatSnackBar);

  readonly saving = signal(false);

  policy: SlaPolicy = this.data.existing ?? {
    monitoredServiceOid: this.data.serviceOid,
    targetPercent: 99.9,
    windowType: 'ROLLING_30_DAYS' as SlaWindowType,
    alertAt20Percent: true,
    alertAt10Percent: true,
    alertOnBreach: true,
    enabled: true,
  };

  save(form: NgForm): void {
    if (form.invalid) return;
    this.saving.set(true);

    const req$ = this.data.existing?.oid
      ? this.api.update(this.data.existing.oid, this.policy)
      : this.api.create({ ...this.policy, monitoredServiceOid: this.data.serviceOid });

    req$.subscribe({
      next: () => {
        this.snackBar.open('SLA policy saved', 'OK', { duration: 3000 });
        this.dialogRef.close(true);
      },
      error: (e) => {
        this.saving.set(false);
        this.snackBar.open(
          e?.error?.message ?? 'Failed to save',
          'Dismiss',
          { duration: 5000 },
        );
      },
    });
  }
}
