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
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';

import { AlertSuppressionService } from '../../../core/services/alert-suppression.service';
import {
  AlertSuppression,
  CreateAlertSuppressionRequest,
  SuppressionReason,
  SuppressionScope,
} from '../../../core/models';

interface DialogData {
  scope: SuppressionScope;
  agentId?: string;
  serviceId?: string;
  serviceName?: string;
}

/**
 * Phase 11 Session 5 — maintenance window scheduler dialog.
 *
 * Scoped to SERVICE, AGENT, or TENANT. Operators supply the start/end
 * instants (as datetime-local inputs) plus a free-text note + reason.
 * The form POSTs via {@link AlertSuppressionService} and returns the
 * created row to the caller so the parent component can refresh its
 * banner / badge.
 */
@Component({
  selector: 'vy-maintenance-window-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>Schedule maintenance window</h2>
    <mat-dialog-content>
      @if (data.serviceName) {
        <p class="target">For service: <strong>{{ data.serviceName }}</strong></p>
      }

      <form #f="ngForm" class="form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Reason</mat-label>
          <mat-select name="reason" required [(ngModel)]="form.reason">
            <mat-option value="MAINTENANCE">Maintenance</mat-option>
            <mat-option value="DEPLOY">Deploy</mat-option>
            <mat-option value="INVESTIGATION">Investigation</mat-option>
            <mat-option value="SNOOZE">Snooze</mat-option>
            <mat-option value="OTHER">Other</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Starts at</mat-label>
          <input
            matInput
            type="datetime-local"
            name="startsAt"
            required
            [(ngModel)]="startsAtLocal" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Ends at</mat-label>
          <input
            matInput
            type="datetime-local"
            name="endsAt"
            required
            [(ngModel)]="endsAtLocal" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Note (optional)</mat-label>
          <input
            matInput
            name="note"
            maxlength="200"
            [(ngModel)]="form.note" />
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="dialogRef.close()" [disabled]="saving()">
        Cancel
      </button>
      <button
        mat-flat-button
        color="primary"
        [disabled]="saving()"
        (click)="save(f)">
        {{ saving() ? 'Scheduling…' : 'Schedule' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form { display: flex; flex-direction: column; }
    .full-width { width: 100%; }
    .target { margin: 0 0 16px; color: var(--vy-text-muted); font-size: 13px; }
  `],
})
export class MaintenanceWindowDialogComponent {
  readonly data: DialogData = inject(MAT_DIALOG_DATA);
  readonly dialogRef = inject<MatDialogRef<MaintenanceWindowDialogComponent, AlertSuppression | undefined>>(MatDialogRef);
  private readonly api = inject(AlertSuppressionService);
  private readonly snackBar = inject(MatSnackBar);

  readonly saving = signal(false);

  form: {
    reason: SuppressionReason;
    note?: string;
  } = { reason: 'MAINTENANCE', note: '' };

  startsAtLocal = this.formatLocal(new Date());
  endsAtLocal = this.formatLocal(new Date(Date.now() + 60 * 60 * 1000));

  save(form: NgForm): void {
    if (form.invalid) return;

    const startsAt = new Date(this.startsAtLocal).toISOString();
    const endsAt = new Date(this.endsAtLocal).toISOString();
    if (new Date(endsAt) <= new Date(startsAt)) {
      this.snackBar.open('End must be after start', 'Dismiss', { duration: 4000 });
      return;
    }

    this.saving.set(true);
    const payload: CreateAlertSuppressionRequest = {
      scope: this.data.scope,
      agentId: this.data.agentId,
      serviceId: this.data.serviceId,
      reason: this.form.reason,
      note: this.form.note,
      startsAt,
      endsAt,
    };

    this.api.create(payload).subscribe({
      next: (created) => {
        this.snackBar.open('Maintenance window scheduled', 'OK', { duration: 3000 });
        this.dialogRef.close(created);
      },
      error: (e) => {
        this.saving.set(false);
        this.snackBar.open(
          e?.error?.message ?? 'Failed to schedule window',
          'Dismiss',
          { duration: 5000 },
        );
      },
    });
  }

  /** Format a Date as the value expected by {@code <input type="datetime-local">}. */
  private formatLocal(d: Date): string {
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
}
