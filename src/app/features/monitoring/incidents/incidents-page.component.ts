import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';

import { IncidentService } from '../../../core/services/incident.service';
import {
  IncidentStatus,
  ServiceIncident,
} from '../../../core/models';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

/**
 * Phase 11 Session 10 — tenant-wide incident list.
 *
 * Minimal viable view: table with status, severity, title, opened time.
 * Clicking a row reveals inline transition actions (Acknowledge, Resolve)
 * and a comment box. A full detail/timeline view can be added later.
 */
@Component({
  selector: 'vy-incidents-page',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatProgressSpinnerModule,
    StatusBadgeComponent,
  ],
  template: `
    <div class="incidents-page">
      <header class="header">
        <div>
          <h1>Incidents</h1>
          <p class="subtitle">Service outages, escalations, and postmortems</p>
        </div>
        <button mat-stroked-button (click)="refresh()">
          <mat-icon>refresh</mat-icon>
          Refresh
        </button>
      </header>

      @if (loading()) {
        <div class="state-wrap"><mat-spinner diameter="32" /></div>
      } @else if (incidents().length === 0) {
        <div class="empty">
          <p>No incidents yet.</p>
          <p class="dim">New incidents appear here when monitored services go DOWN.</p>
        </div>
      } @else {
        <table mat-table [dataSource]="incidents()" class="incidents-table">
          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Status</th>
            <td mat-cell *matCellDef="let i">
              <vy-status-badge [status]="i.status" />
            </td>
          </ng-container>

          <ng-container matColumnDef="severity">
            <th mat-header-cell *matHeaderCellDef>Severity</th>
            <td mat-cell *matCellDef="let i">
              <span [class]="'sev sev-' + i.severity">{{ i.severity }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="title">
            <th mat-header-cell *matHeaderCellDef>Title</th>
            <td mat-cell *matCellDef="let i">
              <a class="title-link" (click)="open(i)">{{ i.title }}</a>
              @if (i.summary) { <div class="dim">{{ i.summary }}</div> }
            </td>
          </ng-container>

          <ng-container matColumnDef="opened">
            <th mat-header-cell *matHeaderCellDef>Opened</th>
            <td mat-cell *matCellDef="let i">
              {{ i.openedAt | date: 'short' }}
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let i">
              @if (i.status === 'INVESTIGATING' || i.status === 'IDENTIFIED' || i.status === 'MONITORING') {
                <button mat-button (click)="resolve(i)">Resolve</button>
              } @else if (i.status === 'RESOLVED') {
                <button mat-button (click)="close(i)">Close</button>
              }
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
    .incidents-page { padding: 24px; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 24px;
    }
    .header h1 { margin: 0; font-size: 20px; font-weight: 600; }
    .subtitle { margin: 4px 0 0; font-size: 13px; color: var(--vy-text-muted); }
    .incidents-table { width: 100%; }
    .dim { color: var(--vy-text-muted); font-size: 11px; }
    .state-wrap, .empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 48px;
      color: var(--vy-text-muted);
    }
    .sev {
      display: inline-block;
      padding: 1px 8px;
      border-radius: 3px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.5px;
    }
    .sev-SEV1 { background: #7f1d1d; color: #fff; }
    .sev-SEV2 { background: #dc2626; color: #fff; }
    .sev-SEV3 { background: #f59e0b; color: #fff; }
    .sev-SEV4 { background: #6b7280; color: #fff; }
    .title-link { color: var(--vy-primary, #2563eb); cursor: pointer; }
    .title-link:hover { text-decoration: underline; }
  `],
})
export class IncidentsPageComponent implements OnInit {
  private readonly api = inject(IncidentService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  open(i: ServiceIncident): void {
    this.router.navigate(['/monitoring/incidents', i.oid]);
  }

  readonly loading = signal(true);
  readonly incidents = signal<ServiceIncident[]>([]);
  readonly columns = ['status', 'severity', 'title', 'opened', 'actions'];

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.loading.set(true);
    this.api.list().subscribe({
      next: (rows) => {
        this.incidents.set(rows ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.incidents.set([]);
        this.loading.set(false);
      },
    });
  }

  resolve(i: ServiceIncident): void {
    this.transition(i, 'RESOLVED');
  }

  close(i: ServiceIncident): void {
    this.transition(i, 'CLOSED');
  }

  private transition(i: ServiceIncident, status: IncidentStatus): void {
    this.api.transition(i.oid, status).subscribe({
      next: () => {
        this.snackBar.open(`Incident → ${status}`, 'OK', { duration: 3000 });
        this.refresh();
      },
      error: (e) =>
        this.snackBar.open(
          e?.error?.message ?? 'Failed to transition',
          'Dismiss',
          { duration: 5000 },
        ),
    });
  }
}
