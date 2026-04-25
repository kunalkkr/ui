import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatDialog, MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';

import { HeartbeatService } from '../../../core/services/heartbeat.service';
import {
  CreateHeartbeatMonitorRequest,
  HeartbeatMonitor,
  HeartbeatState,
} from '../../../core/models';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

/**
 * Phase 11 Session 8 — Heartbeats page. Tenant-wide list + add + pause.
 *
 * Per-row "copy curl" puts the operator one paste away from crontab.
 */
@Component({
  selector: 'vy-heartbeats-page',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    StatusBadgeComponent,
  ],
  template: `
    <div class="heartbeats-page">
      <header class="header">
        <div>
          <h1>Heartbeats</h1>
          <p class="subtitle">Dead-man's-switch monitors for cron jobs, backups, and batch pipelines</p>
        </div>
        <button mat-flat-button color="primary" (click)="openAddDialog()">
          <mat-icon>add</mat-icon> Add heartbeat
        </button>
      </header>

      @if (loading()) {
        <div class="state-wrap"><mat-spinner diameter="32" /></div>
      } @else if (monitors().length === 0) {
        <div class="empty">
          <p>No heartbeats yet.</p>
          <p class="dim">Create one to start monitoring a scheduled job.</p>
        </div>
      } @else {
        <table mat-table [dataSource]="monitors()" class="heartbeats-table">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Name</th>
            <td mat-cell *matCellDef="let m">
              <strong>{{ m.name }}</strong>
              @if (m.description) { <div class="dim">{{ m.description }}</div> }
            </td>
          </ng-container>

          <ng-container matColumnDef="state">
            <th mat-header-cell *matHeaderCellDef>State</th>
            <td mat-cell *matCellDef="let m">
              <vy-status-badge [status]="m.state" />
            </td>
          </ng-container>

          <ng-container matColumnDef="period">
            <th mat-header-cell *matHeaderCellDef>Period</th>
            <td mat-cell *matCellDef="let m">
              every {{ formatDuration(m.periodSeconds) }}
              <div class="dim">+{{ formatDuration(m.graceSeconds) }} grace</div>
            </td>
          </ng-container>

          <ng-container matColumnDef="lastPing">
            <th mat-header-cell *matHeaderCellDef>Last ping</th>
            <td mat-cell *matCellDef="let m">
              {{ m.lastPingAt ? (m.lastPingAt | date: 'short') : '—' }}
              @if (m.lastPingIp) { <div class="dim">from {{ m.lastPingIp }}</div> }
            </td>
          </ng-container>

          <ng-container matColumnDef="curl">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let m">
              <button
                mat-icon-button
                (click)="copyCurl(m)"
                matTooltip="Copy curl snippet">
                <mat-icon>content_copy</mat-icon>
              </button>
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let m">
              @if (m.state === 'PAUSED') {
                <button mat-icon-button (click)="unpause(m)" matTooltip="Resume">
                  <mat-icon>play_arrow</mat-icon>
                </button>
              } @else {
                <button mat-icon-button (click)="pause(m)" matTooltip="Pause">
                  <mat-icon>pause</mat-icon>
                </button>
              }
              <button mat-icon-button (click)="deleteMonitor(m)" matTooltip="Delete">
                <mat-icon>delete</mat-icon>
              </button>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns"></tr>
        </table>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .heartbeats-page { padding: 24px; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 24px;
    }
    .header h1 { margin: 0; font-size: 20px; font-weight: 600; }
    .subtitle { margin: 4px 0 0; font-size: 13px; color: var(--vy-text-muted); }
    .heartbeats-table { width: 100%; }
    .dim { color: var(--vy-text-muted); font-size: 11px; }
    .state-wrap, .empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 48px;
      color: var(--vy-text-muted);
    }
  `],
})
export class HeartbeatsPageComponent implements OnInit {
  private readonly api = inject(HeartbeatService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly monitors = signal<HeartbeatMonitor[]>([]);
  readonly columns = ['name', 'state', 'period', 'lastPing', 'curl', 'actions'];

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.loading.set(true);
    this.api.list().subscribe({
      next: (rows) => {
        this.monitors.set(rows ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.monitors.set([]);
        this.loading.set(false);
      },
    });
  }

  openAddDialog(): void {
    const ref = this.dialog.open(AddHeartbeatDialogComponent, { width: '520px' });
    ref.afterClosed().subscribe((created) => {
      if (created) this.refresh();
    });
  }

  pause(m: HeartbeatMonitor): void {
    this.api.pause(m.oid).subscribe({
      next: () => {
        this.snackBar.open(`Paused ${m.name}`, 'OK', { duration: 2500 });
        this.refresh();
      },
      error: (e) => this.snackBar.open(e?.error?.message ?? 'Pause failed', 'Dismiss', { duration: 5000 }),
    });
  }

  unpause(m: HeartbeatMonitor): void {
    this.api.unpause(m.oid).subscribe({
      next: () => {
        this.snackBar.open(`Resumed ${m.name}`, 'OK', { duration: 2500 });
        this.refresh();
      },
      error: (e) => this.snackBar.open(e?.error?.message ?? 'Resume failed', 'Dismiss', { duration: 5000 }),
    });
  }

  deleteMonitor(m: HeartbeatMonitor): void {
    if (!confirm(`Delete heartbeat "${m.name}"?`)) return;
    this.api.delete(m.oid).subscribe({
      next: () => {
        this.snackBar.open(`Deleted ${m.name}`, 'OK', { duration: 3000 });
        this.refresh();
      },
      error: (e) => this.snackBar.open(e?.error?.message ?? 'Delete failed', 'Dismiss', { duration: 5000 }),
    });
  }

  copyCurl(m: HeartbeatMonitor): void {
    const snippet = `curl -fsS ${m.pingUrl} > /dev/null`;
    navigator.clipboard.writeText(snippet).then(
      () => this.snackBar.open('Copied curl snippet', 'OK', { duration: 2500 }),
      () => this.snackBar.open('Copy failed', 'Dismiss', { duration: 3000 }),
    );
  }

  formatDuration(sec: number): string {
    if (sec < 60) return `${sec}s`;
    if (sec < 3600) return `${Math.round(sec / 60)}m`;
    if (sec < 86400) return `${Math.round(sec / 3600)}h`;
    return `${Math.round(sec / 86400)}d`;
  }
}

/** Inline dialog — kept in the same file for S08 to keep the footprint small. */
@Component({
  selector: 'vy-add-heartbeat-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>Add heartbeat</h2>
    <mat-dialog-content>
      <form #f="ngForm" class="form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Name</mat-label>
          <input matInput required name="name" [(ngModel)]="form.name" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Description</mat-label>
          <input matInput name="description" [(ngModel)]="form.description" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Period (seconds)</mat-label>
          <input matInput type="number" required min="1" name="periodSeconds" [(ngModel)]="form.periodSeconds" />
          <mat-hint>86400 = 1 day, 3600 = 1 hour</mat-hint>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Grace (seconds)</mat-label>
          <input matInput type="number" min="0" name="graceSeconds" [(ngModel)]="form.graceSeconds" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Alert recipients (comma-separated)</mat-label>
          <input matInput name="recipients" [(ngModel)]="recipientsRaw" />
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="ref.close()" [disabled]="saving">Cancel</button>
      <button mat-flat-button color="primary" [disabled]="saving" (click)="save(f)">
        {{ saving ? 'Adding…' : 'Add' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form { display: flex; flex-direction: column; }
    .full-width { width: 100%; }
  `],
})
export class AddHeartbeatDialogComponent {
  readonly ref = inject<MatDialogRef<AddHeartbeatDialogComponent, HeartbeatMonitor | undefined>>(MatDialogRef);
  private readonly api = inject(HeartbeatService);
  private readonly snackBar = inject(MatSnackBar);

  saving = false;
  form: CreateHeartbeatMonitorRequest = {
    name: '',
    description: '',
    periodSeconds: 86400,
    graceSeconds: 3600,
  };
  recipientsRaw = '';

  save(form: NgForm): void {
    if (form.invalid) return;
    this.saving = true;
    const payload: CreateHeartbeatMonitorRequest = {
      ...this.form,
      alertRecipients: this.recipientsRaw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0),
    };
    this.api.create(payload).subscribe({
      next: (created) => {
        this.snackBar.open(`Created ${created.name}`, 'OK', { duration: 3000 });
        this.ref.close(created);
      },
      error: (e) => {
        this.saving = false;
        this.snackBar.open(
          e?.error?.message ?? 'Failed to create heartbeat',
          'Dismiss',
          { duration: 5000 },
        );
      },
    });
  }
}
