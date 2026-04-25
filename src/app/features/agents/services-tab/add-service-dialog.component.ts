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
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';

import { MonitoredServicesService } from '../services/monitored-services.service';
import {
  CreateMonitoredServiceRequest,
  MonitoredService,
  MonitoredServiceType,
} from '../../../core/models';

interface DialogData {
  agentId: string;
}

/**
 * Phase 11 Session 3 — "Add monitored service" dialog.
 *
 * Accepts minimal data for the four monitor types (systemd, tcp, http,
 * pidfile) and POSTs via {@link MonitoredServicesService}. The target
 * label shifts based on the chosen type to guide the operator.
 */
@Component({
  selector: 'vy-add-service-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>Add monitored service</h2>
    <mat-dialog-content>
      <form #f="ngForm" class="form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Display name</mat-label>
          <input
            matInput
            name="name"
            required
            maxlength="80"
            [(ngModel)]="form.name" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Type</mat-label>
          <mat-select
            name="type"
            required
            [(ngModel)]="form.type">
            <mat-option value="systemd">systemd unit</mat-option>
            <mat-option value="tcp">TCP port</mat-option>
            <mat-option value="http">HTTP endpoint</mat-option>
            <mat-option value="pidfile">PID file</mat-option>
            <mat-option value="docker">Docker container</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>{{ targetLabel() }}</mat-label>
          <input
            matInput
            name="target"
            required
            [(ngModel)]="form.target" />
        </mat-form-field>

        @if (form.type === 'http') {
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Expected HTTP status</mat-label>
            <input
              matInput
              type="number"
              name="expectStatus"
              [(ngModel)]="form.expectStatus" />
          </mat-form-field>
        }

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Probe timeout (ms)</mat-label>
          <input
            matInput
            type="number"
            name="timeoutMs"
            [(ngModel)]="form.timeoutMs" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Alert recipients (comma-separated)</mat-label>
          <input
            matInput
            name="recipients"
            [(ngModel)]="recipientsRaw" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Runbook URL (optional)</mat-label>
          <input
            matInput
            name="runbookUrl"
            [(ngModel)]="form.runbookUrl"
            placeholder="https://wiki.acme.io/runbooks/postgres" />
          <mat-hint>Rendered in alert emails as a "Full runbook" link.</mat-hint>
        </mat-form-field>

        <!-- Phase 11 S04 — auto-recovery -->
        <section class="auto-recover">
          <mat-slide-toggle name="autoRecoverEnabled" [(ngModel)]="form.autoRecoverEnabled">
            Auto-recover on failure
          </mat-slide-toggle>
          <p class="hint">
            When enabled, the agent attempts a systemctl restart after the
            service has been DOWN for the threshold below.
          </p>
          @if (form.autoRecoverEnabled) {
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>systemd unit (optional — defaults to target for systemd monitors)</mat-label>
              <input
                matInput
                name="autoRecoverSystemdUnit"
                [(ngModel)]="form.autoRecoverSystemdUnit"
                placeholder="postgresql.service" />
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Restart after N consecutive DOWN probes</mat-label>
              <input
                matInput
                type="number"
                min="1"
                name="autoRecoverAfterConsecutive"
                [(ngModel)]="form.autoRecoverAfterConsecutive" />
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Max restart attempts per hour</mat-label>
              <input
                matInput
                type="number"
                min="1"
                name="autoRecoverMaxPerHour"
                [(ngModel)]="form.autoRecoverMaxPerHour" />
              <mat-hint>Rate limit to prevent restart loops.</mat-hint>
            </mat-form-field>
          }
        </section>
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
        {{ saving() ? 'Adding…' : 'Add' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form { display: flex; flex-direction: column; }
    .full-width { width: 100%; }
    .auto-recover {
      border-top: 1px solid var(--vy-border, #e5e7eb);
      padding-top: 12px;
      margin-top: 8px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .hint {
      margin: 0 0 8px;
      font-size: 11px;
      color: var(--vy-text-muted);
    }
  `],
})
export class AddServiceDialogComponent {
  readonly data: DialogData = inject(MAT_DIALOG_DATA);
  readonly dialogRef = inject<MatDialogRef<AddServiceDialogComponent, MonitoredService | undefined>>(MatDialogRef);
  private readonly api = inject(MonitoredServicesService);
  private readonly snackBar = inject(MatSnackBar);

  readonly saving = signal(false);

  form: {
    name: string;
    type: MonitoredServiceType;
    target: string;
    timeoutMs?: number;
    expectStatus?: number;
    runbookUrl?: string;
    autoRecoverEnabled?: boolean;
    autoRecoverSystemdUnit?: string;
    autoRecoverAfterConsecutive?: number;
    autoRecoverMaxPerHour?: number;
  } = {
    name: '',
    type: 'tcp',
    target: '',
    timeoutMs: 2000,
    runbookUrl: '',
    autoRecoverEnabled: false,
    autoRecoverSystemdUnit: '',
    autoRecoverAfterConsecutive: 2,
    autoRecoverMaxPerHour: 3,
  };

  recipientsRaw = '';

  targetLabel(): string {
    switch (this.form.type) {
      case 'systemd': return 'Unit name (e.g. nginx.service)';
      case 'tcp':     return 'host:port (e.g. localhost:5432)';
      case 'http':    return 'URL (e.g. http://localhost:8080/health)';
      case 'pidfile': return 'Absolute file path';
      case 'docker':  return 'Container ID or name (e.g. postgres-primary)';
      default:        return 'Target';
    }
  }

  save(form: NgForm): void {
    if (form.invalid) return;
    this.saving.set(true);

    const payload: CreateMonitoredServiceRequest = {
      name: this.form.name.trim(),
      type: this.form.type,
      target: this.form.target.trim(),
      timeoutMs: this.form.timeoutMs,
      expectStatus: this.form.type === 'http' ? this.form.expectStatus : undefined,
      alertRecipients: this.recipientsRaw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0),
      runbookUrl: this.form.runbookUrl?.trim() || undefined,
      autoRecoverEnabled: this.form.autoRecoverEnabled,
      autoRecoverSystemdUnit: this.form.autoRecoverEnabled
        ? (this.form.autoRecoverSystemdUnit?.trim() || undefined)
        : undefined,
      autoRecoverAfterConsecutive: this.form.autoRecoverEnabled
        ? this.form.autoRecoverAfterConsecutive
        : undefined,
      autoRecoverMaxPerHour: this.form.autoRecoverEnabled
        ? this.form.autoRecoverMaxPerHour
        : undefined,
    };

    this.api.create(this.data.agentId, payload).subscribe({
      next: (created) => {
        this.snackBar.open(`Added ${created.name}`, 'OK', { duration: 3000 });
        this.dialogRef.close(created);
      },
      error: (e) => {
        this.saving.set(false);
        this.snackBar.open(
          e?.error?.message ?? 'Failed to add service',
          'Dismiss',
          { duration: 5000 },
        );
      },
    });
  }
}
