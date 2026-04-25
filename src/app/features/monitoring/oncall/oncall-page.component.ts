import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';

import { OnCallService } from '../../../core/services/oncall.service';
import {
  EscalationPolicy,
  EscalationRun,
  OnCallSchedule,
  RotationType,
} from '../../../core/models';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

/**
 * Phase 11 Session 9 — On-Call page with three tabs: schedules,
 * escalation policies, and active escalation runs.
 *
 * Inline forms keep the file count small. The schedule + policy
 * dialogs accept comma-separated UUID lists for members / step
 * targets — a richer user-picker UX is deferred.
 */
@Component({
  selector: 'vy-oncall-page',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    FormsModule,
    MatTabsModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    StatusBadgeComponent,
  ],
  template: `
    <div class="oncall-page">
      <header class="header">
        <h1>On-call</h1>
        <p class="subtitle">Rotation schedules, escalation policies, and live runs</p>
      </header>

      <mat-tab-group>
        <!-- Schedules -->
        <mat-tab label="Schedules">
          <ng-template matTabContent>
            <div class="tab-actions">
              <button mat-flat-button color="primary" (click)="openScheduleDialog()">
                <mat-icon>add</mat-icon> Add schedule
              </button>
            </div>
            @if (schedules().length === 0) {
              <div class="empty">No schedules yet.</div>
            } @else {
              <table mat-table [dataSource]="schedules()">
                <ng-container matColumnDef="name">
                  <th mat-header-cell *matHeaderCellDef>Name</th>
                  <td mat-cell *matCellDef="let s">
                    <strong>{{ s.name }}</strong>
                    @if (s.description) { <div class="dim">{{ s.description }}</div> }
                  </td>
                </ng-container>
                <ng-container matColumnDef="rotation">
                  <th mat-header-cell *matHeaderCellDef>Rotation</th>
                  <td mat-cell *matCellDef="let s">{{ s.rotationType }}</td>
                </ng-container>
                <ng-container matColumnDef="members">
                  <th mat-header-cell *matHeaderCellDef>Members</th>
                  <td mat-cell *matCellDef="let s">{{ s.rotationMembers?.length ?? 0 }}</td>
                </ng-container>
                <ng-container matColumnDef="actions">
                  <th mat-header-cell *matHeaderCellDef></th>
                  <td mat-cell *matCellDef="let s">
                    <button mat-icon-button (click)="deleteSchedule(s)">
                      <mat-icon>delete</mat-icon>
                    </button>
                  </td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="scheduleColumns"></tr>
                <tr mat-row *matRowDef="let row; columns: scheduleColumns"></tr>
              </table>
            }
          </ng-template>
        </mat-tab>

        <!-- Policies -->
        <mat-tab label="Escalation policies">
          <ng-template matTabContent>
            <div class="tab-actions">
              <button mat-flat-button color="primary" (click)="openPolicyDialog()">
                <mat-icon>add</mat-icon> Add policy
              </button>
            </div>
            @if (policies().length === 0) {
              <div class="empty">No escalation policies yet.</div>
            } @else {
              <table mat-table [dataSource]="policies()">
                <ng-container matColumnDef="name">
                  <th mat-header-cell *matHeaderCellDef>Name</th>
                  <td mat-cell *matCellDef="let p">
                    <strong>{{ p.name }}</strong>
                    @if (p.description) { <div class="dim">{{ p.description }}</div> }
                  </td>
                </ng-container>
                <ng-container matColumnDef="steps">
                  <th mat-header-cell *matHeaderCellDef>Steps</th>
                  <td mat-cell *matCellDef="let p">{{ p.steps?.length ?? 0 }}</td>
                </ng-container>
                <ng-container matColumnDef="actions">
                  <th mat-header-cell *matHeaderCellDef></th>
                  <td mat-cell *matCellDef="let p">
                    <button mat-icon-button (click)="deletePolicy(p)">
                      <mat-icon>delete</mat-icon>
                    </button>
                  </td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="policyColumns"></tr>
                <tr mat-row *matRowDef="let row; columns: policyColumns"></tr>
              </table>
            }
          </ng-template>
        </mat-tab>

        <!-- Active runs -->
        <mat-tab label="Active escalations">
          <ng-template matTabContent>
            @if (runs().length === 0) {
              <div class="empty">No escalation runs.</div>
            } @else {
              <table mat-table [dataSource]="runs()">
                <ng-container matColumnDef="status">
                  <th mat-header-cell *matHeaderCellDef>Status</th>
                  <td mat-cell *matCellDef="let r">
                    <vy-status-badge [status]="r.status" />
                  </td>
                </ng-container>
                <ng-container matColumnDef="subject">
                  <th mat-header-cell *matHeaderCellDef>Subject</th>
                  <td mat-cell *matCellDef="let r">
                    <strong>{{ r.subjectLabel ?? r.subjectType }}</strong>
                    <div class="dim">{{ r.subjectType }}</div>
                  </td>
                </ng-container>
                <ng-container matColumnDef="step">
                  <th mat-header-cell *matHeaderCellDef>Step</th>
                  <td mat-cell *matCellDef="let r">{{ r.currentStep }}</td>
                </ng-container>
                <ng-container matColumnDef="next">
                  <th mat-header-cell *matHeaderCellDef>Next advance</th>
                  <td mat-cell *matCellDef="let r">{{ r.nextAdvanceAt | date: 'short' }}</td>
                </ng-container>
                <ng-container matColumnDef="actions">
                  <th mat-header-cell *matHeaderCellDef></th>
                  <td mat-cell *matCellDef="let r">
                    @if (r.status === 'RUNNING') {
                      <button mat-button color="primary" (click)="ack(r)">
                        Acknowledge
                      </button>
                    }
                  </td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="runColumns"></tr>
                <tr mat-row *matRowDef="let row; columns: runColumns"></tr>
              </table>
            }
          </ng-template>
        </mat-tab>
      </mat-tab-group>
    </div>
  `,
  styles: [`
    :host { display: block; padding: 24px; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 600; }
    .subtitle { margin: 4px 0 24px; font-size: 13px; color: var(--vy-text-muted); }
    .tab-actions { display: flex; justify-content: flex-end; padding: 16px 0; }
    .empty { text-align: center; padding: 48px; color: var(--vy-text-muted); }
    .dim { color: var(--vy-text-muted); font-size: 11px; }
    table { width: 100%; }
  `],
})
export class OnCallPageComponent implements OnInit {
  private readonly api = inject(OnCallService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly schedules = signal<OnCallSchedule[]>([]);
  readonly policies = signal<EscalationPolicy[]>([]);
  readonly runs = signal<EscalationRun[]>([]);

  readonly scheduleColumns = ['name', 'rotation', 'members', 'actions'];
  readonly policyColumns = ['name', 'steps', 'actions'];
  readonly runColumns = ['status', 'subject', 'step', 'next', 'actions'];

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.api.listSchedules().subscribe({
      next: (rows) => this.schedules.set(rows ?? []),
      error: () => this.schedules.set([]),
    });
    this.api.listPolicies().subscribe({
      next: (rows) => this.policies.set(rows ?? []),
      error: () => this.policies.set([]),
    });
    this.api.listRuns().subscribe({
      next: (rows) => this.runs.set(rows ?? []),
      error: () => this.runs.set([]),
    });
  }

  openScheduleDialog(): void {
    const ref = this.dialog.open(OnCallScheduleDialogComponent, { width: '520px' });
    ref.afterClosed().subscribe((created) => {
      if (created) this.refresh();
    });
  }

  deleteSchedule(s: OnCallSchedule): void {
    if (!s.oid || !confirm(`Delete schedule "${s.name}"?`)) return;
    this.api.deleteSchedule(s.oid).subscribe({
      next: () => {
        this.snackBar.open('Schedule deleted', 'OK', { duration: 2500 });
        this.refresh();
      },
      error: (e) =>
        this.snackBar.open(e?.error?.message ?? 'Delete failed', 'Dismiss', { duration: 5000 }),
    });
  }

  openPolicyDialog(): void {
    const ref = this.dialog.open(EscalationPolicyDialogComponent, { width: '520px' });
    ref.afterClosed().subscribe((created) => {
      if (created) this.refresh();
    });
  }

  deletePolicy(p: EscalationPolicy): void {
    if (!p.oid || !confirm(`Delete policy "${p.name}"?`)) return;
    this.api.deletePolicy(p.oid).subscribe({
      next: () => {
        this.snackBar.open('Policy deleted', 'OK', { duration: 2500 });
        this.refresh();
      },
      error: (e) =>
        this.snackBar.open(e?.error?.message ?? 'Delete failed', 'Dismiss', { duration: 5000 }),
    });
  }

  ack(r: EscalationRun): void {
    this.api.acknowledgeRun(r.oid).subscribe({
      next: () => {
        this.snackBar.open('Acknowledged', 'OK', { duration: 2500 });
        this.refresh();
      },
      error: (e) =>
        this.snackBar.open(e?.error?.message ?? 'Ack failed', 'Dismiss', { duration: 5000 }),
    });
  }
}

/** Inline schedule dialog. */
@Component({
  selector: 'vy-oncall-schedule-dialog',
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
    <h2 mat-dialog-title>Add on-call schedule</h2>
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
          <mat-label>Timezone</mat-label>
          <input matInput name="timezone" [(ngModel)]="form.timezone" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Rotation type</mat-label>
          <mat-select name="rotationType" [(ngModel)]="form.rotationType">
            <mat-option value="WEEKLY">Weekly</mat-option>
            <mat-option value="DAILY">Daily</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Rotation start (ISO timestamp)</mat-label>
          <input matInput required name="rotationStart" [(ngModel)]="form.rotationStart" />
          <mat-hint>e.g. 2026-04-15T09:00:00Z</mat-hint>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Member user IDs (comma-separated UUIDs)</mat-label>
          <input matInput required name="members" [(ngModel)]="membersRaw" />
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
  styles: [`.form { display: flex; flex-direction: column; } .full-width { width: 100%; }`],
})
export class OnCallScheduleDialogComponent {
  readonly ref = inject<MatDialogRef<OnCallScheduleDialogComponent, OnCallSchedule | undefined>>(MatDialogRef);
  private readonly api = inject(OnCallService);
  private readonly snackBar = inject(MatSnackBar);

  saving = false;
  form: OnCallSchedule = {
    name: '',
    description: '',
    timezone: 'UTC',
    rotationType: 'WEEKLY' as RotationType,
    rotationStart: new Date().toISOString(),
    rotationMembers: [],
  };
  membersRaw = '';

  save(form: NgForm): void {
    if (form.invalid) return;
    this.saving = true;
    this.form.rotationMembers = this.membersRaw
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    this.api.createSchedule(this.form).subscribe({
      next: (created) => {
        this.snackBar.open('Schedule added', 'OK', { duration: 3000 });
        this.ref.close(created);
      },
      error: (e) => {
        this.saving = false;
        this.snackBar.open(e?.error?.message ?? 'Failed to add', 'Dismiss', { duration: 5000 });
      },
    });
  }
}

/** Inline escalation policy dialog. */
@Component({
  selector: 'vy-escalation-policy-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
  ],
  template: `
    <h2 mat-dialog-title>Add escalation policy</h2>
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

        <p class="step-label">Steps</p>
        @for (step of stepsLocal; track $index) {
          <div class="step-row">
            <mat-form-field appearance="outline">
              <mat-label>Recipient email</mat-label>
              <input matInput [(ngModel)]="step.targetRef" [name]="'tr' + $index" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Wait (min)</mat-label>
              <input matInput type="number" [(ngModel)]="step.waitMinutes" [name]="'wm' + $index" />
            </mat-form-field>
            <button mat-icon-button (click)="removeStep($index)">
              <mat-icon>close</mat-icon>
            </button>
          </div>
        }
        <button mat-stroked-button type="button" (click)="addStep()">
          <mat-icon>add</mat-icon> Add step
        </button>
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
    .step-label { margin: 12px 0 4px; font-size: 12px; color: var(--vy-text-muted); }
    .step-row { display: flex; gap: 8px; align-items: center; }
    .step-row mat-form-field { flex: 1; }
  `],
})
export class EscalationPolicyDialogComponent {
  readonly ref = inject<MatDialogRef<EscalationPolicyDialogComponent, EscalationPolicy | undefined>>(MatDialogRef);
  private readonly api = inject(OnCallService);
  private readonly snackBar = inject(MatSnackBar);

  saving = false;
  form: EscalationPolicy = { name: '', description: '', steps: [] };
  stepsLocal: { type: 'SCHEDULE' | 'USER' | 'TEAM' | 'END'; targetRef: string; waitMinutes: number }[] = [
    { type: 'USER', targetRef: '', waitMinutes: 5 },
  ];

  addStep(): void {
    this.stepsLocal.push({ type: 'USER', targetRef: '', waitMinutes: 5 });
  }

  removeStep(i: number): void {
    this.stepsLocal.splice(i, 1);
  }

  save(form: NgForm): void {
    if (form.invalid) return;
    this.saving = true;
    this.form.steps = this.stepsLocal.filter((s) => s.targetRef && s.targetRef.trim().length > 0);
    this.api.createPolicy(this.form).subscribe({
      next: (created) => {
        this.snackBar.open('Policy added', 'OK', { duration: 3000 });
        this.ref.close(created);
      },
      error: (e) => {
        this.saving = false;
        this.snackBar.open(e?.error?.message ?? 'Failed to add', 'Dismiss', { duration: 5000 });
      },
    });
  }
}
