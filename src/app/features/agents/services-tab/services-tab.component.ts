import {
  Component,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
  input,
  signal,
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subject, filter, takeUntil } from 'rxjs';

import { MonitoredServicesService } from '../services/monitored-services.service';
import {
  MonitoredService,
  MonitoredServiceState,
} from '../../../core/models';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { AddServiceDialogComponent } from './add-service-dialog.component';
import { MaintenanceBannerComponent } from './maintenance-banner.component';
import { MaintenanceWindowDialogComponent } from './maintenance-window-dialog.component';
import { SnoozeMenuComponent } from './snooze-menu.component';
import { CertBadgeComponent } from './cert-badge.component';
import { ComposeProjectCardComponent } from './compose-project-card.component';
import { ComposeProjectService } from '../../../core/services/compose-project.service';
import { ComposeProjectSummary } from '../../../core/models';

/**
 * Phase 11 Session 3 — Services tab on the agent detail page.
 *
 * Renders a live table of every monitor configured on the agent. Rows
 * flip in real time via the STOMP {@code /topic/services/{tenantId}}
 * subscription — no polling. The "+ Add" button opens a dialog that
 * persists a new monitor via the backend CRUD endpoint and refreshes
 * the table on close.
 *
 * Conventions match the compliance-tab component: signals for state,
 * inline template, standalone imports, destroy$ Subject for teardown.
 */
@Component({
  selector: 'vy-services-tab',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    MatTableModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    StatusBadgeComponent,
    MaintenanceBannerComponent,
    SnoozeMenuComponent,
    CertBadgeComponent,
    ComposeProjectCardComponent,
  ],
  template: `
    <div class="services-tab">
      <header class="header">
        <div>
          <h2>Services</h2>
          <p class="subtitle">Uptime monitors configured on this agent</p>
        </div>
        <div class="header-actions">
          @if (composeProjects().length > 0) {
            <mat-button-toggle-group
              [value]="viewMode()"
              (change)="viewMode.set($event.value)"
              hideSingleSelectionIndicator="true"
              class="view-toggle">
              <mat-button-toggle value="flat" matTooltip="Flat list">
                <mat-icon>view_list</mat-icon>
              </mat-button-toggle>
              <mat-button-toggle value="compose" matTooltip="Grouped by Compose project">
                <mat-icon>view_module</mat-icon>
              </mat-button-toggle>
            </mat-button-toggle-group>
          }
          <button mat-stroked-button (click)="scheduleAgentMaintenance()">
            <mat-icon>engineering</mat-icon>
            Schedule maintenance
          </button>
          <button mat-flat-button color="primary" (click)="openAddDialog()">
            <mat-icon>add</mat-icon>
            Add Service
          </button>
        </div>
      </header>

      <vy-maintenance-banner #banner />

      @if (viewMode() === 'compose' && composeProjects().length > 0) {
        <section class="compose-group">
          <h3>Compose projects</h3>
          <div class="compose-grid">
            @for (p of composeProjects(); track p.projectName) {
              <vy-compose-project-card [project]="p" />
            }
          </div>
        </section>
      }


      @if (viewMode() === 'flat') {
      @if (loading()) {
        <div class="state-wrap">
          <mat-spinner diameter="32"></mat-spinner>
        </div>
      } @else if (services().length === 0) {
        <div class="empty-state">
          <p>No services configured.</p>
          <p class="dim">
            Add one via the button above, or declare services in
            <code>agent.yaml</code> — the agent will register them
            automatically on the next probe cycle.
          </p>
        </div>
      } @else {
        <table mat-table [dataSource]="services()" class="services-table">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Service</th>
            <td mat-cell *matCellDef="let s">
              <strong>{{ s.name }}</strong>
              <div class="dim">{{ s.type }} · {{ s.target }}</div>
            </td>
          </ng-container>

          <ng-container matColumnDef="state">
            <th mat-header-cell *matHeaderCellDef>State</th>
            <td mat-cell *matCellDef="let s">
              <vy-status-badge [status]="s.lastState" />
              @if (s.lastEventKind === 'docker_crash_loop') {
                <span class="crash-loop-badge" matTooltip="Container is in a crash loop — auto-restart halted">
                  🔁 CRASH LOOP
                </span>
              }
            </td>
          </ng-container>

          <ng-container matColumnDef="checked">
            <th mat-header-cell *matHeaderCellDef>Last checked</th>
            <td mat-cell *matCellDef="let s">
              {{ s.lastCheckedAt ? (s.lastCheckedAt | date: 'short') : '—' }}
            </td>
          </ng-container>

          <ng-container matColumnDef="latency">
            <th mat-header-cell *matHeaderCellDef>Latency</th>
            <td mat-cell *matCellDef="let s">
              {{ s.lastLatencyMs != null ? s.lastLatencyMs + ' ms' : '—' }}
            </td>
          </ng-container>

          <ng-container matColumnDef="uptime">
            <th mat-header-cell *matHeaderCellDef>Uptime 24h</th>
            <td mat-cell *matCellDef="let s">
              {{ s.uptime24h != null ? s.uptime24h.toFixed(2) + '%' : '—' }}
            </td>
          </ng-container>

          <ng-container matColumnDef="cert">
            <th mat-header-cell *matHeaderCellDef>Cert</th>
            <td mat-cell *matCellDef="let s">
              <vy-cert-badge [service]="s" />
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let s">
              <vy-snooze-menu
                [agentId]="agentId()"
                [serviceId]="s.oid"
                (snoozed)="banner?.refresh()" />
              <button
                mat-icon-button
                (click)="deleteService(s)"
                matTooltip="Delete">
                <mat-icon>delete</mat-icon>
              </button>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
        </table>
      }
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .services-tab { padding: 24px; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
    }
    .header h2 { margin: 0; font-size: 18px; font-weight: 600; }
    .header-actions { display: flex; gap: 8px; }
    .compose-group { margin-top: 16px; }
    .compose-group h3 { margin: 0 0 8px; font-size: 13px; font-weight: 600; color: var(--vy-text-muted); text-transform: uppercase; letter-spacing: 0.5px; }
    .compose-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 12px; margin-bottom: 16px; }
    .crash-loop-badge {
      display: inline-block;
      margin-left: 6px;
      padding: 1px 8px;
      border-radius: 10px;
      background: #7f1d1d;
      color: #fff;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.5px;
      animation: pulse 1.8s ease-in-out infinite;
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50%      { opacity: 0.55; }
    }
    .view-toggle { margin-right: 8px; }
    .subtitle {
      margin: 4px 0 0;
      font-size: 12px;
      color: var(--vy-text-muted);
    }
    .services-table { width: 100%; }
    .dim { color: var(--vy-text-muted); font-size: 11px; }
    .state-wrap,
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 48px 24px;
      color: var(--vy-text-muted);
      text-align: center;
    }
    .empty-state p { margin: 4px 0; }
    code {
      background: var(--vy-surface-muted, #f3f4f6);
      padding: 1px 5px;
      border-radius: 3px;
      font-size: 11px;
    }
  `],
})
export class ServicesTabComponent implements OnInit, OnDestroy {
  readonly agentId = input.required<string>();

  @ViewChild('banner') banner?: MaintenanceBannerComponent;

  private readonly servicesApi = inject(MonitoredServicesService);
  private readonly composeApi = inject(ComposeProjectService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroy$ = new Subject<void>();

  readonly loading = signal(true);
  readonly services = signal<MonitoredService[]>([]);
  readonly composeProjects = signal<ComposeProjectSummary[]>([]);

  /** Phase 11 S16 — flat table vs compose-project cards view toggle. */
  readonly viewMode = signal<'flat' | 'compose'>('flat');
  readonly displayedColumns = [
    'name',
    'state',
    'checked',
    'latency',
    'uptime',
    'cert',
    'actions',
  ];

  ngOnInit(): void {
    this.refresh();

    // Patch-in-place on STOMP pushes so the table flips without a fetch.
    this.servicesApi
      .liveStateChanges()
      .pipe(
        takeUntil(this.destroy$),
        filter((e) => e.agentId === this.agentId()),
      )
      .subscribe((update) => {
        this.services.update((current) =>
          current.map((s) =>
            s.oid === update.monitoredServiceId
              ? {
                  ...s,
                  lastState: update.newState as MonitoredServiceState,
                  lastStateSince: update.occurredAt,
                  lastCheckedAt: update.occurredAt,
                  lastLatencyMs: update.latencyMs,
                }
              : s,
          ),
        );
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  refresh(): void {
    this.loading.set(true);
    this.servicesApi.list(this.agentId()).subscribe({
      next: (rows) => {
        this.services.set(rows ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.services.set([]);
        this.loading.set(false);
        this.snackBar.open('Failed to load services', 'Dismiss', { duration: 5000 });
      },
    });

    // Phase 11 S16 — compose project aggregation (best-effort).
    this.composeApi.listByAgent(this.agentId()).subscribe({
      next: (rows) => this.composeProjects.set(rows ?? []),
      error: () => this.composeProjects.set([]),
    });
  }

  openAddDialog(): void {
    const ref = this.dialog.open<
      AddServiceDialogComponent,
      { agentId: string },
      MonitoredService | undefined
    >(AddServiceDialogComponent, {
      width: '520px',
      data: { agentId: this.agentId() },
    });
    ref.afterClosed().subscribe((created) => {
      if (created) this.refresh();
    });
  }

  scheduleAgentMaintenance(): void {
    const ref = this.dialog.open(MaintenanceWindowDialogComponent, {
      width: '520px',
      data: { scope: 'AGENT', agentId: this.agentId() },
    });
    ref.afterClosed().subscribe((created) => {
      if (created) this.banner?.refresh();
    });
  }

  deleteService(svc: MonitoredService): void {
    if (!confirm(`Delete monitor for "${svc.name}"?`)) return;
    this.servicesApi.delete(this.agentId(), svc.oid).subscribe({
      next: () => {
        this.snackBar.open(`Deleted ${svc.name}`, 'OK', { duration: 3000 });
        this.refresh();
      },
      error: (e) =>
        this.snackBar.open(
          e?.error?.message ?? 'Delete failed',
          'Dismiss',
          { duration: 5000 },
        ),
    });
  }
}
