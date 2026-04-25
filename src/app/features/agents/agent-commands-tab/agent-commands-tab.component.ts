import { Component, inject, input, signal, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { AgentStore } from '../stores/agent.store';
import { AgentSectionComponent } from '../shared/agent-section/agent-section.component';

@Component({
  selector: 'vy-agent-commands-tab',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule, MatButtonModule,
    MatIconModule, MatPaginatorModule, MatTooltipModule,
    StatusBadgeComponent, DatePipe,
    AgentSectionComponent,
  ],
  template: `
    <div class="oc">
      <!-- Command history -->
      <vy-agent-section
        title="Command history"
        [subtitle]="store.commandsTotalElements() + ' total · most recent first'"
        [flush]="true">
        @if (store.commandsLoading()) {
          <div class="oc__state">Loading…</div>
        } @else if (store.commands().length === 0) {
          <div class="oc__empty">
            <mat-icon>history</mat-icon>
            <p>No commands have been issued against this agent yet.</p>
            <p class="oc__empty-hint">Use <b>Run command</b> at the top of the page to queue one.</p>
          </div>
        } @else {
          <div class="oc__table-wrap">
            <table mat-table [dataSource]="store.commands()" multiTemplateDataRows class="oc__table">
              <ng-container matColumnDef="expander">
                <th mat-header-cell *matHeaderCellDef class="oc__col-exp"></th>
                <td mat-cell *matCellDef="let row" class="oc__col-exp">
                  <mat-icon class="oc__chev" [class.oc__chev--open]="isExpanded(row)">
                    {{ isExpanded(row) ? 'expand_more' : 'chevron_right' }}
                  </mat-icon>
                </td>
              </ng-container>
              <ng-container matColumnDef="commandType">
                <th mat-header-cell *matHeaderCellDef>Command</th>
                <td mat-cell *matCellDef="let row">
                  <code class="oc__code">{{ row.commandType }}</code>
                </td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Status</th>
                <td mat-cell *matCellDef="let row"><vy-status-badge [status]="row.status" /></td>
              </ng-container>
              <ng-container matColumnDef="issuedAt">
                <th mat-header-cell *matHeaderCellDef>Issued</th>
                <td mat-cell *matCellDef="let row">{{ row.issuedAt | date:'short' }}</td>
              </ng-container>
              <ng-container matColumnDef="result">
                <th mat-header-cell *matHeaderCellDef>Result</th>
                <td mat-cell *matCellDef="let row" class="oc__result">
                  @if (row.result) {
                    <span class="oc__result-preview">{{ previewResult(row.result) }}</span>
                  } @else {
                    <span class="oc__dim">—</span>
                  }
                </td>
              </ng-container>

              <!-- Expanded detail row -->
              <ng-container matColumnDef="expandedDetail">
                <td mat-cell *matCellDef="let row" [attr.colspan]="commandColumns.length">
                  @if (isExpanded(row)) {
                    <div class="oc__detail">
                      <div class="oc__detail-head">
                        <span class="oc__detail-label">Full output</span>
                        @if (row.result) {
                          <button mat-stroked-button class="oc__detail-copy" (click)="copyResult(row.result); $event.stopPropagation()">
                            <mat-icon>content_copy</mat-icon> Copy
                          </button>
                        }
                      </div>
                      @if (row.result) {
                        <pre class="oc__detail-pre">{{ row.result }}</pre>
                      } @else {
                        <p class="oc__dim oc__detail-empty">No output was returned for this command.</p>
                      }
                    </div>
                  }
                </td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="commandColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: commandColumns;"
                  class="oc__row"
                  [class.oc__row--open]="isExpanded(row)"
                  (click)="toggleExpand(row)"></tr>
              <tr mat-row *matRowDef="let row; columns: ['expandedDetail']"
                  class="oc__row-detail"
                  [class.oc__row-detail--open]="isExpanded(row)"></tr>
            </table>
          </div>
          <mat-paginator class="oc__paginator"
                         [length]="store.commandsTotalElements()"
                         [pageSize]="store.commandsSize()"
                         [pageIndex]="store.commandsPage()"
                         [pageSizeOptions]="[10, 20, 50]"
                         (page)="onPageChange($event)" />
        }
      </vy-agent-section>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .oc {
      padding: 0 20px 20px;
      display: flex; flex-direction: column; gap: 20px;
    }

    /* States */
    .oc__state {
      padding: 32px; text-align: center; color: var(--vy-text-muted);
      font-size: 13px;
    }
    .oc__empty {
      padding: 40px 24px; text-align: center;
      display: flex; flex-direction: column; align-items: center; gap: 6px;
      color: var(--vy-text-muted);
    }
    .oc__empty mat-icon { font-size: 40px; width: 40px; height: 40px; opacity: 0.4; margin-bottom: 8px; }
    .oc__empty p { margin: 0; font-size: 13px; }
    .oc__empty-hint { font-size: 11px !important; }

    /* Table */
    .oc__table-wrap { overflow-x: auto; }
    .oc__table { width: 100%; }
    .oc__table ::ng-deep .mat-mdc-header-cell,
    .oc__table ::ng-deep .mat-mdc-cell {
      padding: 10px 14px;
      font-size: 12.5px;
    }
    .oc__table ::ng-deep .mat-mdc-row { height: 44px; }
    .oc__code {
      font-family: ui-monospace, Menlo, monospace;
      font-size: 12px;
      background: var(--vy-bg-elevated);
      border: 1px solid var(--vy-border);
      padding: 2px 8px;
      border-radius: 4px;
      color: var(--vy-text-primary);
    }
    .oc__result {
      max-width: 420px;
      color: var(--vy-text-secondary);
    }
    .oc__result-preview {
      display: inline-block;
      max-width: 100%;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      vertical-align: middle;
      font-family: ui-monospace, Menlo, monospace;
      font-size: 11.5px;
    }
    .oc__dim { color: var(--vy-text-muted); }

    /* Clickable data row + expand chevron */
    .oc__col-exp { width: 36px; padding-right: 0 !important; text-align: center; }
    .oc__chev {
      font-size: 20px; width: 20px; height: 20px;
      color: var(--vy-text-muted);
      transition: transform 0.15s ease, color 0.15s ease;
    }
    .oc__chev--open { color: var(--vy-primary); }
    .oc__row { cursor: pointer; }
    .oc__row:hover td { background: rgba(99, 102, 241, 0.04); }
    .oc__row--open td { background: rgba(99, 102, 241, 0.06); }

    /* Detail row — fully collapsed (zero height + no padding/border) when
     * not open, so consecutive data rows sit flush against each other. */
    .oc__row-detail { height: 0 !important; min-height: 0 !important; }
    .oc__row-detail td {
      padding: 0 !important;
      border: 0 !important;
      height: 0 !important;
      line-height: 0 !important;
    }
    .oc__row-detail--open { height: auto !important; }
    .oc__row-detail--open td {
      padding: 0 !important;
      height: auto !important;
      line-height: normal !important;
    }
    /* When the detail row is open, remove the separator under its parent
     * data row so the detail panel looks attached to the row that opened it. */
    .oc__row--open td { border-bottom-color: transparent !important; }

    .oc__detail {
      padding: 12px 16px 16px;
      background: var(--vy-bg-elevated);
      display: flex; flex-direction: column; gap: 8px;
    }
    .oc__detail-head {
      display: flex; justify-content: space-between; align-items: center;
    }
    .oc__detail-label {
      font-size: 10px; font-weight: 700; letter-spacing: 0.06em;
      text-transform: uppercase; color: var(--vy-text-muted);
    }
    .oc__detail-copy mat-icon {
      font-size: 16px; width: 16px; height: 16px; margin-right: 4px;
    }
    .oc__detail-pre {
      margin: 0;
      padding: 12px 14px;
      background: #0f172a;
      color: #e2e8f0;
      border: 1px solid var(--vy-border);
      border-radius: 8px;
      font-family: ui-monospace, Menlo, "SF Mono", monospace;
      font-size: 11.5px; line-height: 1.55;
      white-space: pre-wrap;
      word-break: break-word;
      max-height: 360px;
      overflow: auto;
    }
    .oc__detail-empty {
      margin: 0; font-size: 12px; font-style: italic;
    }

    .oc__paginator {
      background: var(--vy-bg-surface);
      border-top: 1px solid var(--vy-border);
    }
  `],
})
export class AgentCommandsTabComponent implements OnInit {
  agentId = input.required<string>();
  readonly store = inject(AgentStore);
  private readonly snackBar = inject(MatSnackBar);

  commandColumns = ['expander', 'commandType', 'status', 'issuedAt', 'result'];
  readonly expandedRowId = signal<string | null>(null);

  isExpanded(row: { oid?: string; id?: string }): boolean {
    const id = row?.oid ?? row?.id ?? null;
    return id != null && this.expandedRowId() === id;
  }

  toggleExpand(row: { oid?: string; id?: string }): void {
    const id = row?.oid ?? row?.id ?? null;
    if (id == null) return;
    this.expandedRowId.update(curr => (curr === id ? null : id));
  }

  previewResult(text: string): string {
    const firstLine = (text ?? '').split('\n')[0] ?? '';
    return firstLine.length > 80 ? firstLine.slice(0, 80) + '…' : firstLine;
  }

  copyResult(text: string): void {
    try {
      navigator.clipboard.writeText(text);
      this.snackBar.open('Copied to clipboard', 'OK', { duration: 2000 });
    } catch {
      this.snackBar.open('Copy failed', 'Close', { duration: 2500 });
    }
  }

  ngOnInit(): void {
    this.store.resetCommandsPagination();
    this.store.loadCommands(this.agentId());
  }

  onPageChange(event: PageEvent): void {
    this.store.setCommandsPage(event.pageIndex);
    if (event.pageSize !== this.store.commandsSize()) {
      this.store.setCommandsSize(event.pageSize);
    }
    this.store.loadCommands(this.agentId());
  }
}
