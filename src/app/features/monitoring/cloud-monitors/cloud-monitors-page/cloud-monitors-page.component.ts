import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';

import { CloudMonitorService } from '../services/cloud-monitor.service';
import { CloudMonitor } from '../models/cloud-monitor.model';
import { AddCloudMonitorDialogComponent } from '../add-cloud-monitor-dialog/add-cloud-monitor-dialog.component';

/**
 * Phase 11 S17 — tenant-wide cloud monitors list.
 *
 * Mirrors the Incidents page shape: table of rows with state pill,
 * provider chip, last-polled timestamp, plus a refresh button and
 * an "Add cloud monitor" FAB. Clicking a row routes to the detail
 * view (trend chart + metric tiles).
 */
@Component({
  selector: 'vy-cloud-monitors-page',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    MatButtonModule,
    MatChipsModule,
    MatDialogModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTableModule,
  ],
  template: `
    <div class="cloud-monitors-page">
      <header class="header">
        <div>
          <h1>Cloud Monitors</h1>
          <p class="subtitle">Polls of cloud-managed services — RDS, Aurora, ElastiCache, and more.</p>
        </div>
        <div class="actions">
          <button mat-stroked-button (click)="refresh()">
            <mat-icon>refresh</mat-icon>
            Refresh
          </button>
          <button mat-flat-button color="primary" (click)="openAddDialog()">
            <mat-icon>add</mat-icon>
            Add cloud monitor
          </button>
        </div>
      </header>

      @if (loading()) {
        <div class="state-wrap"><mat-spinner diameter="32" /></div>
      } @else if (monitors().length === 0) {
        <div class="empty">
          <p>No cloud monitors yet.</p>
          <p class="dim">Click "Add cloud monitor" to watch an RDS instance, Aurora cluster, or ElastiCache cache.</p>
        </div>
      } @else {
        <table mat-table [dataSource]="monitors()" class="cloud-monitors-table">
          <ng-container matColumnDef="state">
            <th mat-header-cell *matHeaderCellDef>State</th>
            <td mat-cell *matCellDef="let m">
              <span class="pill" [class]="'pill-' + m.lastState">{{ m.lastState }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Name</th>
            <td mat-cell *matCellDef="let m">
              <strong>{{ m.displayName || m.name }}</strong>
              <div class="dim">{{ m.name }}</div>
            </td>
          </ng-container>

          <ng-container matColumnDef="provider">
            <th mat-header-cell *matHeaderCellDef>Provider</th>
            <td mat-cell *matCellDef="let m">
              <mat-chip-set>
                <mat-chip>{{ prettyProvider(m.provider) }}</mat-chip>
              </mat-chip-set>
            </td>
          </ng-container>

          <ng-container matColumnDef="lastPolled">
            <th mat-header-cell *matHeaderCellDef>Last polled</th>
            <td mat-cell *matCellDef="let m">
              @if (m.lastPolledAt) {
                {{ m.lastPolledAt | date: 'short' }}
              } @else {
                <span class="dim">never</span>
              }
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let m">
              <button
                mat-icon-button
                (click)="deleteMonitor(m); $event.stopPropagation()"
                matTooltip="Delete monitor">
                <mat-icon>delete</mat-icon>
              </button>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr
            mat-row
            *matRowDef="let row; columns: columns"
            class="row-clickable"
            (click)="openDetail(row)"></tr>
        </table>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .cloud-monitors-page {
        padding: 24px;
      }
      .header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 24px;
      }
      .header h1 {
        margin: 0;
        font-size: 22px;
        font-weight: 600;
      }
      .subtitle {
        margin: 4px 0 0;
        color: var(--vy-text-muted);
        font-size: 13px;
      }
      .actions {
        display: flex;
        gap: 8px;
      }
      .state-wrap,
      .empty {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 64px;
        color: var(--vy-text-muted);
      }
      .dim {
        color: var(--vy-text-muted);
        font-size: 11px;
      }
      .cloud-monitors-table {
        width: 100%;
      }
      .row-clickable {
        cursor: pointer;
      }
      .row-clickable:hover {
        background: var(--vy-hover, #f3f4f6);
      }
      .pill {
        padding: 2px 10px;
        border-radius: 10px;
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      .pill-UP {
        background: #dcfce7;
        color: #166534;
      }
      .pill-DEGRADED {
        background: #fef3c7;
        color: #92400e;
      }
      .pill-DOWN {
        background: #fee2e2;
        color: #991b1b;
      }
      .pill-UNKNOWN {
        background: #f3f4f6;
        color: #6b7280;
      }
      .pill-MAINTENANCE {
        background: #e0e7ff;
        color: #3730a3;
      }
    `,
  ],
})
export class CloudMonitorsPageComponent implements OnInit {
  private readonly api = inject(CloudMonitorService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly monitors = signal<CloudMonitor[]>([]);
  readonly loading = signal(true);
  readonly columns = ['state', 'name', 'provider', 'lastPolled', 'actions'];

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.loading.set(true);
    this.api.list().subscribe({
      next: (list) => {
        this.monitors.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.monitors.set([]);
        this.loading.set(false);
      },
    });
  }

  openAddDialog(): void {
    const ref = this.dialog.open(AddCloudMonitorDialogComponent, {
      width: '680px',
      maxHeight: '90vh',
    });
    ref.afterClosed().subscribe((added) => {
      if (added) this.refresh();
    });
  }

  openDetail(m: CloudMonitor): void {
    this.router.navigate(['/monitoring/cloud-monitors', m.oid]);
  }

  deleteMonitor(m: CloudMonitor): void {
    if (!confirm(`Delete cloud monitor "${m.name}"?`)) return;
    this.api.delete(m.oid).subscribe({
      next: () => {
        this.snack.open('Cloud monitor deleted', 'OK', { duration: 3000 });
        this.refresh();
      },
      error: (e) =>
        this.snack.open(
          e?.error?.message ?? 'Failed to delete',
          'Dismiss',
          { duration: 5000 },
        ),
    });
  }

  prettyProvider(slug: string): string {
    const map: Record<string, string> = {
      aws_rds: 'AWS RDS',
      aws_aurora: 'AWS Aurora',
      aws_elasticache: 'AWS ElastiCache',
      aws_lambda: 'AWS Lambda',
      aws_ecs: 'AWS ECS',
      aws_msk: 'AWS MSK',
      aws_sqs: 'AWS SQS',
      aws_s3: 'AWS S3',
      aws_alb_nlb: 'AWS ALB/NLB',
      aws_opensearch: 'AWS OpenSearch',
      gcp_cloud_run: 'GCP Cloud Run',
      gcp_cloud_sql: 'GCP Cloud SQL',
      gcp_memorystore: 'GCP Memorystore',
      gcp_pubsub: 'GCP Pub/Sub',
      azure_sql: 'Azure SQL',
      azure_redis: 'Azure Redis',
      azure_storage: 'Azure Storage',
      http_probe: 'HTTP Probe',
    };
    return map[slug] ?? slug;
  }
}
