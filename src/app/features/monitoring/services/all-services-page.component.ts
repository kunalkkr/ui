import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';

import { MonitoredServicesService } from '../../agents/services/monitored-services.service';
import { MonitoredService } from '../../../core/models';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

/**
 * Tenant-wide "All Services" page — shows every monitored service
 * across all agents in one flat list. Phase 11 convenience view so
 * operators don't have to drill into each agent to see service health.
 */
@Component({
  selector: 'vy-all-services-page',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTableModule,
    StatusBadgeComponent,
  ],
  template: `
    <div class="all-services-page">
      <header class="header">
        <div>
          <h1>All Services</h1>
          <p class="subtitle">
            Every monitored service across all agents
          </p>
        </div>
        <button mat-stroked-button (click)="refresh()">
          <mat-icon>refresh</mat-icon>
          Refresh
        </button>
      </header>

      @if (loading()) {
        <div class="state-wrap"><mat-spinner diameter="32" /></div>
      } @else if (services().length === 0) {
        <div class="empty">
          <p>No monitored services yet.</p>
          <p class="dim">Services appear here when agents start reporting.</p>
        </div>
      } @else {
        <table mat-table [dataSource]="services()" class="services-table">
          <ng-container matColumnDef="state">
            <th mat-header-cell *matHeaderCellDef>State</th>
            <td mat-cell *matCellDef="let s">
              <vy-status-badge [status]="s.lastState" />
            </td>
          </ng-container>

          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Service</th>
            <td mat-cell *matCellDef="let s">
              <strong>{{ s.name }}</strong>
              <div class="dim">{{ s.type }} · {{ s.target }}</div>
            </td>
          </ng-container>

          <ng-container matColumnDef="lastEvent">
            <th mat-header-cell *matHeaderCellDef>Last Event</th>
            <td mat-cell *matCellDef="let s">
              @if (s.lastEventKind) {
                <span class="event-kind" [class]="'kind-' + s.lastEventKind">
                  {{ s.lastEventKind }}
                </span>
              } @else {
                <span class="dim">—</span>
              }
            </td>
          </ng-container>

          <ng-container matColumnDef="lastChecked">
            <th mat-header-cell *matHeaderCellDef>Last Checked</th>
            <td mat-cell *matCellDef="let s">
              @if (s.lastCheckedAt) {
                {{ s.lastCheckedAt | date: 'short' }}
              } @else {
                <span class="dim">never</span>
              }
            </td>
          </ng-container>

          <ng-container matColumnDef="latency">
            <th mat-header-cell *matHeaderCellDef>Latency</th>
            <td mat-cell *matCellDef="let s">
              @if (s.lastLatencyMs != null) {
                {{ s.lastLatencyMs }}ms
              } @else {
                <span class="dim">—</span>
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
    .all-services-page { padding: 24px; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 24px;
    }
    .header h1 { margin: 0; font-size: 22px; font-weight: 600; }
    .subtitle { margin: 4px 0 0; color: var(--vy-text-muted); font-size: 13px; }
    .services-table { width: 100%; }
    .dim { color: var(--vy-text-muted); font-size: 11px; }
    .state-wrap, .empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 64px;
      color: var(--vy-text-muted);
    }
    .event-kind {
      padding: 2px 8px;
      border-radius: 8px;
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
    }
    .kind-up { background: #dcfce7; color: #166534; }
    .kind-down { background: #fee2e2; color: #991b1b; }
    .kind-auto_recovered { background: #dbeafe; color: #1e40af; }
    .kind-escalation { background: #fef3c7; color: #92400e; }
    .kind-docker_crash_loop { background: #fce7f3; color: #9d174d; }
  `],
})
export class AllServicesPageComponent implements OnInit {
  private readonly api = inject(MonitoredServicesService);

  readonly services = signal<MonitoredService[]>([]);
  readonly loading = signal(true);
  readonly columns = ['state', 'name', 'lastEvent', 'lastChecked', 'latency'];

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.loading.set(true);
    this.api.listAll().subscribe({
      next: (list) => {
        this.services.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.services.set([]);
        this.loading.set(false);
      },
    });
  }
}
