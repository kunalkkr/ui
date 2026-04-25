import { Component, OnInit, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AgentsService } from '../services/agents.service';
import { RemediationRecord } from '../../../core/models';

/**
 * Remediation history for one agent. Paginated table backed by
 * {@code agents.getRemediationHistory(agentId, page, size)} which returns
 * a Spring {@code PageResponse<RemediationRecord>}.
 *
 * Read-only — users cannot edit historical rows. Actions on new remediations
 * happen in RemediationDrawerComponent (Step 11), not here.
 *
 * Embedded in Step 14's dashboard under the "Remediation History" tab /
 * accordion panel. Refreshable via the public {@code reload()} method so
 * the parent can trigger a refresh after a new remediation is queued or
 * after a WebSocket completion event arrives (Step 13).
 */
@Component({
  selector: 'vy-remediation-history',
  standalone: true,
  imports: [
    DatePipe, MatTableModule, MatPaginatorModule, MatIconModule,
    MatTooltipModule, MatProgressSpinnerModule,
  ],
  template: `
    <div class="hist-wrap">
      <div class="hist-header">
        <div>
          <h3>Remediation History</h3>
          <p class="sub">
            @if (totalElements() > 0) {
              {{ totalElements() }} {{ totalElements() === 1 ? 'remediation' : 'remediations' }} for this agent
            } @else if (!loading()) {
              No remediations yet
            } @else {
              Loading…
            }
          </p>
        </div>
        <button type="button"
                class="refresh-btn"
                (click)="reload()"
                [disabled]="loading()"
                matTooltip="Refresh">
          <mat-icon>refresh</mat-icon>
        </button>
      </div>

      @if (loading() && rows().length === 0) {
        <div class="state-wrap">
          <mat-spinner diameter="28"></mat-spinner>
          <p>Loading remediation history…</p>
        </div>
      } @else if (totalElements() === 0) {
        <div class="state-wrap">
          <mat-icon>history</mat-icon>
          <p>No remediations have been applied to this agent yet.</p>
        </div>
      } @else {
        <div class="table-container">
          <table mat-table [dataSource]="rows()" class="full-width hist-table">

            <ng-container matColumnDef="checkId">
              <th mat-header-cell *matHeaderCellDef>Check</th>
              <td mat-cell *matCellDef="let row">
                <code class="check-id">{{ row.checkId }}</code>
                <div class="check-name" [matTooltip]="row.checkName">{{ row.checkName }}</div>
              </td>
            </ng-container>

            <ng-container matColumnDef="actionId">
              <th mat-header-cell *matHeaderCellDef>Action</th>
              <td mat-cell *matCellDef="let row">
                <code class="action-id">{{ row.actionId }}</code>
              </td>
            </ng-container>

            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let row">
                <span class="status-pill st-{{ row.status.toLowerCase() }}">
                  {{ row.status }}
                </span>
              </td>
            </ng-container>

            <ng-container matColumnDef="riskLevel">
              <th mat-header-cell *matHeaderCellDef>Risk</th>
              <td mat-cell *matCellDef="let row">
                <span class="risk risk-{{ row.riskLevel }}">{{ row.riskLevel }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="initiatedByEmail">
              <th mat-header-cell *matHeaderCellDef>Initiated By</th>
              <td mat-cell *matCellDef="let row" class="user-cell">
                {{ row.initiatedByEmail || '—' }}
              </td>
            </ng-container>

            <ng-container matColumnDef="prePost">
              <th mat-header-cell *matHeaderCellDef>Pre → Post</th>
              <td mat-cell *matCellDef="let row" class="pre-post">
                {{ row.preStatus }}
                <mat-icon>arrow_forward</mat-icon>
                {{ row.postStatus || '?' }}
              </td>
            </ng-container>

            <ng-container matColumnDef="createdAt">
              <th mat-header-cell *matHeaderCellDef>When</th>
              <td mat-cell *matCellDef="let row"
                  [matTooltip]="row.createdAt | date:'medium'">
                {{ row.createdAt | date:'short' }}
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns;"
                [class.pending]="row.status === 'PENDING'"></tr>
          </table>

          <mat-paginator [length]="totalElements()"
                         [pageSize]="pageSize()"
                         [pageIndex]="pageIndex()"
                         [pageSizeOptions]="[25, 50, 100]"
                         (page)="onPage($event)">
          </mat-paginator>
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .hist-wrap {
      background: var(--vy-bg-surface);
      border: 1px solid var(--vy-border);
      border-radius: 12px;
      overflow: hidden;
    }

    .hist-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      border-bottom: 1px solid var(--vy-border);
    }
    .hist-header h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      color: var(--vy-text-primary);
    }
    .hist-header .sub {
      margin: 2px 0 0;
      font-size: 11px;
      color: var(--vy-text-muted);
    }
    .refresh-btn {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      border: 1px solid var(--vy-border);
      background: transparent;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: var(--vy-text-secondary);
      transition: background 0.15s ease, color 0.15s ease;
    }
    .refresh-btn:hover:not([disabled]) {
      background: rgba(99, 102, 241, 0.06);
      color: var(--vy-text-primary);
    }
    .refresh-btn[disabled] { opacity: 0.5; cursor: not-allowed; }
    .refresh-btn mat-icon { font-size: 18px; width: 18px; height: 18px; }

    .state-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px 20px;
      gap: 10px;
      color: var(--vy-text-muted);
      text-align: center;
    }
    .state-wrap mat-icon { font-size: 36px; width: 36px; height: 36px; opacity: 0.4; }
    .state-wrap p { margin: 0; font-size: 12px; max-width: 280px; }

    .table-container { overflow-x: auto; }
    .full-width { width: 100%; }
    .hist-table {
      background: transparent;
    }

    /* Columns */
    .check-id {
      font-family: ui-monospace, Menlo, "SF Mono", monospace;
      font-size: 11px;
      color: var(--vy-text-primary);
      background: rgba(148, 163, 184, 0.1);
      padding: 2px 6px;
      border-radius: 3px;
    }
    .check-name {
      font-size: 11px;
      color: var(--vy-text-muted);
      margin-top: 2px;
      max-width: 220px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .action-id {
      font-family: ui-monospace, Menlo, "SF Mono", monospace;
      font-size: 11px;
      color: var(--vy-text-secondary);
    }

    .user-cell {
      font-size: 12px;
      color: var(--vy-text-secondary);
      max-width: 180px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .pre-post {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-family: ui-monospace, Menlo, "SF Mono", monospace;
      font-size: 11px;
      color: var(--vy-text-secondary);
    }
    .pre-post mat-icon {
      font-size: 14px;
      width: 14px;
      height: 14px;
      color: var(--vy-text-muted);
    }

    /* Status pills */
    .status-pill {
      display: inline-block;
      padding: 2px 10px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      white-space: nowrap;
    }
    .st-pending      { background: #e5e7eb; color: #374151; }
    .st-in_progress  { background: #dbeafe; color: #1e40af; }
    .st-completed    { background: #dcfce7; color: #166534; }
    .st-failed       { background: #fee2e2; color: #991b1b; }
    .st-rolled_back  { background: #fef3c7; color: #92400e; }
    .st-acknowledged { background: #f1f5f9; color: #475569; }

    /* Risk pills */
    .risk {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
    }
    .risk-low    { background: #dcfce7; color: #166534; }
    .risk-medium { background: #fef3c7; color: #92400e; }
    .risk-high   { background: #fee2e2; color: #991b1b; }

    /* Pending rows — subtle indigo tint */
    tr.pending { background: rgba(99, 102, 241, 0.04); }

    /* Hide the subtle border on the inner mat-row */
    .hist-table ::ng-deep .mat-mdc-row:last-child .mat-mdc-cell {
      border-bottom: none;
    }

    @media (max-width: 768px) {
      .check-name, .user-cell { display: none; }
      .hist-header { padding: 12px 16px; }
    }
    @media (max-width: 480px) {
      .pre-post, .action-id { display: none; }
    }
  `],
})
export class RemediationHistoryComponent implements OnInit {
  agentId = input.required<string>();

  private readonly agents = inject(AgentsService);

  readonly displayedColumns = [
    'checkId', 'actionId', 'status', 'riskLevel',
    'initiatedByEmail', 'prePost', 'createdAt',
  ];

  readonly rows = signal<RemediationRecord[]>([]);
  readonly totalElements = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(50);
  readonly loading = signal(false);

  ngOnInit(): void {
    this.load();
  }

  /** Public refresh — callable from the parent (e.g., after a new apply). */
  reload(): void {
    this.load();
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.agents
      .getRemediationHistory(this.agentId(), this.pageIndex(), this.pageSize())
      .subscribe({
        next: (page) => {
          this.rows.set(page.content);
          this.totalElements.set(page.totalElements);
          this.loading.set(false);
        },
        error: () => {
          this.rows.set([]);
          this.totalElements.set(0);
          this.loading.set(false);
        },
      });
  }
}
