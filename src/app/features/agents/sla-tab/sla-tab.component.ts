import { Component, OnInit, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { forkJoin, of } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';

import { SlaService } from '../../../core/services/sla.service';
import { MonitoredServicesService } from '../services/monitored-services.service';
import {
  MonitoredService,
  SlaOverviewRow,
  SlaPolicy,
  SlaSnapshot,
} from '../../../core/models';
import { SlaPolicyDialogComponent } from './sla-policy-dialog.component';
import { SlaGaugeComponent } from './sla-gauge.component';

interface SlaRow {
  service: MonitoredService;
  policy?: SlaPolicy;
  snapshot?: SlaSnapshot;
}

/**
 * Phase 11 Session 7 — SLA tab on the agent detail page.
 *
 * Lists every monitored service on the agent and, for each, shows its
 * SLA target / actual uptime / budget remaining. "Add SLA" opens the
 * policy dialog for services without one; an existing policy can be
 * edited or deleted inline.
 */
@Component({
  selector: 'vy-sla-tab',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    SlaGaugeComponent,
  ],
  template: `
    <div class="sla-tab">
      <header class="header">
        <div>
          <h2>SLA policies</h2>
          <p class="subtitle">Uptime targets &amp; error budgets for monitors on this agent</p>
        </div>
      </header>

      @if (loading()) {
        <div class="state-wrap"><mat-spinner diameter="32" /></div>
      } @else if (rows().length === 0) {
        <div class="empty">No monitored services on this agent yet.</div>
      } @else {
        <table mat-table [dataSource]="rows()" class="sla-table">
          <ng-container matColumnDef="service">
            <th mat-header-cell *matHeaderCellDef>Service</th>
            <td mat-cell *matCellDef="let r">
              <strong>{{ r.service.name }}</strong>
              <div class="dim">{{ r.service.type }} · {{ r.service.target }}</div>
            </td>
          </ng-container>

          <ng-container matColumnDef="target">
            <th mat-header-cell *matHeaderCellDef>Target</th>
            <td mat-cell *matCellDef="let r">
              @if (r.policy) { {{ r.policy.targetPercent }}% } @else { — }
            </td>
          </ng-container>

          <ng-container matColumnDef="actual">
            <th mat-header-cell *matHeaderCellDef>Actual</th>
            <td mat-cell *matCellDef="let r">
              @if (r.snapshot) { {{ r.snapshot.actualUptimePercent }}% } @else { — }
            </td>
          </ng-container>

          <ng-container matColumnDef="budget">
            <th mat-header-cell *matHeaderCellDef>Budget remaining</th>
            <td mat-cell *matCellDef="let r">
              @if (r.snapshot) {
                <span [class]="bucketClass(r.snapshot.bucket)">
                  {{ formatDuration(r.snapshot.budgetRemainingSeconds) }}
                  ({{ (r.snapshot.budgetRemainingFraction * 100).toFixed(1) }}%)
                </span>
              } @else { — }
            </td>
          </ng-container>

          <ng-container matColumnDef="gauge">
            <th mat-header-cell *matHeaderCellDef>Gauge</th>
            <td mat-cell *matCellDef="let r">
              @if (r.snapshot) {
                <vy-sla-gauge [fraction]="r.snapshot.budgetRemainingFraction" />
              } @else { — }
            </td>
          </ng-container>

          <ng-container matColumnDef="window">
            <th mat-header-cell *matHeaderCellDef>Window</th>
            <td mat-cell *matCellDef="let r">
              @if (r.policy) {
                {{ prettyWindow(r.policy.windowType) }}
              } @else { — }
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let r">
              @if (!r.policy) {
                <button mat-stroked-button (click)="addPolicy(r.service)">
                  <mat-icon>add</mat-icon> Add SLA
                </button>
              } @else {
                <button mat-icon-button (click)="editPolicy(r)">
                  <mat-icon>edit</mat-icon>
                </button>
                <button mat-icon-button (click)="deletePolicy(r)" matTooltip="Delete SLA policy">
                  <mat-icon>delete</mat-icon>
                </button>
              }
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns;"></tr>
        </table>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .sla-tab { padding: 24px; }
    .header { margin-bottom: 24px; }
    .header h2 { margin: 0; font-size: 18px; font-weight: 600; }
    .subtitle { margin: 4px 0 0; font-size: 12px; color: var(--vy-text-muted); }
    .sla-table { width: 100%; }
    .dim { color: var(--vy-text-muted); font-size: 11px; }
    .state-wrap, .empty {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 48px;
      color: var(--vy-text-muted);
    }
    .bucket-NONE { color: var(--vy-success); }
    .bucket-LOW_20 { color: var(--vy-warning); font-weight: 600; }
    .bucket-CRITICAL_10 { color: var(--vy-error); font-weight: 600; }
    .bucket-BREACHED { color: #7f1d1d; font-weight: 700; }
  `],
})
export class SlaTabComponent implements OnInit {
  readonly agentId = input.required<string>();

  private readonly slaApi = inject(SlaService);
  private readonly servicesApi = inject(MonitoredServicesService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly rows = signal<SlaRow[]>([]);
  readonly columns = ['service', 'target', 'actual', 'budget', 'gauge', 'window', 'actions'];

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.loading.set(true);
    this.servicesApi.list(this.agentId()).subscribe({
      next: (services) => {
        if (!services.length) {
          this.rows.set([]);
          this.loading.set(false);
          return;
        }
        const lookups = services.map((s) =>
          this.slaApi.getByService(s.oid).pipe(
            catchError(() => of(undefined)),
            switchMap((policy) => {
              if (!policy?.oid) return of({ service: s, policy: undefined, snapshot: undefined });
              return this.slaApi.latestSnapshot(policy.oid).pipe(
                catchError(() => of(undefined)),
                switchMap((snap) => of({ service: s, policy, snapshot: snap })),
              );
            }),
          ),
        );
        forkJoin(lookups).subscribe({
          next: (allRows) => {
            this.rows.set(allRows as SlaRow[]);
            this.loading.set(false);
          },
          error: () => {
            this.rows.set(services.map((s) => ({ service: s })));
            this.loading.set(false);
          },
        });
      },
      error: () => {
        this.rows.set([]);
        this.loading.set(false);
      },
    });
  }

  addPolicy(service: MonitoredService): void {
    const ref = this.dialog.open(SlaPolicyDialogComponent, {
      width: '480px',
      data: { serviceOid: service.oid, serviceName: service.name },
    });
    ref.afterClosed().subscribe((saved) => {
      if (saved) this.refresh();
    });
  }

  editPolicy(row: SlaRow): void {
    const ref = this.dialog.open(SlaPolicyDialogComponent, {
      width: '480px',
      data: {
        serviceOid: row.service.oid,
        serviceName: row.service.name,
        existing: row.policy,
      },
    });
    ref.afterClosed().subscribe((saved) => {
      if (saved) this.refresh();
    });
  }

  deletePolicy(row: SlaRow): void {
    if (!row.policy?.oid) return;
    if (!confirm(`Delete SLA policy for "${row.service.name}"?`)) return;
    this.slaApi.delete(row.policy.oid).subscribe({
      next: () => {
        this.snackBar.open('SLA policy deleted', 'OK', { duration: 3000 });
        this.refresh();
      },
      error: (e) =>
        this.snackBar.open(
          e?.error?.message ?? 'Failed to delete',
          'Dismiss',
          { duration: 5000 },
        ),
    });
  }

  prettyWindow(w: string): string {
    switch (w) {
      case 'ROLLING_7_DAYS': return 'Rolling 7 days';
      case 'ROLLING_30_DAYS': return 'Rolling 30 days';
      case 'ROLLING_90_DAYS': return 'Rolling 90 days';
      case 'CALENDAR_MONTH': return 'Calendar month';
      case 'CALENDAR_QUARTER': return 'Calendar quarter';
      default: return w;
    }
  }

  bucketClass(bucket: string): string {
    return 'bucket-' + bucket;
  }

  formatDuration(seconds: number): string {
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
    return `${Math.floor(seconds / 86400)}d ${Math.floor((seconds % 86400) / 3600)}h`;
  }
}
