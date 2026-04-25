import { Component, OnInit, inject, input, output, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { animate, state, style, transition, trigger } from '@angular/animations';

import { AgentsService } from '../services/agents.service';
import { CheckResultResponse } from '../../../core/models';

/**
 * Per-check drill-down table.
 *
 * Shows the 235 results for one compliance scan (agent + score_id) with
 * filter bar, status icons, severity pills, and expandable detail rows.
 * Click the row to expand; click "Fix" to emit {@code fixRequested} so
 * the parent can open the RemediationDrawer; click "Re-scan" to emit
 * {@code rescanRequested} so the parent can call
 * {@code agents.triggerComplianceRescan}.
 *
 * Fetches data itself (on input changes) — the parent only needs to supply
 * agentId + scoreId.
 */
@Component({
  selector: 'vy-compliance-check-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatFormFieldModule, MatSelectModule, MatInputModule,
    MatIconModule, MatButtonModule, MatChipsModule, MatTooltipModule,
    MatProgressSpinnerModule,
  ],
  animations: [
    trigger('detailExpand', [
      state('collapsed', style({ height: '0px', minHeight: '0' })),
      state('expanded', style({ height: '*' })),
      transition('expanded <=> collapsed', animate('180ms cubic-bezier(0.4, 0, 0.2, 1)')),
    ]),
  ],
  templateUrl: './compliance-check-list.component.html',
  styleUrl: './compliance-check-list.component.scss',
})
export class ComplianceCheckListComponent implements OnInit {
  /** Inputs: the parent supplies these after the user clicks a score row. */
  agentId = input.required<string>();
  scoreId = input.required<string>();

  /** Outputs for parent-controlled remediation + rescan flows. */
  fixRequested = output<CheckResultResponse>();
  rescanRequested = output<CheckResultResponse>();

  private readonly agents = inject(AgentsService);

  readonly loading = signal(true);
  readonly rows = signal<CheckResultResponse[]>([]);
  readonly expandedRow = signal<CheckResultResponse | null>(null);

  /** Filter state (ngModel). */
  searchText = '';
  statusFilter = '';
  severityFilter = '';

  /** Derived rows after applying search + filters. */
  readonly filteredRows = computed(() => {
    const all = this.rows();
    const status = this.statusFilter;
    const severity = this.severityFilter;
    const q = this.searchText.trim().toLowerCase();
    return all.filter(r => {
      if (status && r.status !== status) return false;
      if (severity && r.severity !== severity) return false;
      if (q && !r.checkId.toLowerCase().includes(q) && !r.checkName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  });

  /** MatTable needs a DataSource that we keep in sync with filteredRows(). */
  readonly dataSource = new MatTableDataSource<CheckResultResponse>([]);

  readonly displayedColumns = [
    'status', 'severity', 'checkId', 'checkName', 'duration', 'actions',
  ];

  /** Summary counts for the header. */
  readonly counts = computed(() => {
    const all = this.rows();
    return {
      total: all.length,
      passed: all.filter(r => r.status === 'PASS').length,
      failed: all.filter(r => r.status === 'FAIL').length,
      warned: all.filter(r => r.status === 'WARN').length,
      errored: all.filter(r => r.status === 'ERROR').length,
    };
  });

  constructor() {
    // Keep the MatTable DataSource in sync with the filtered rows signal.
    effect(() => {
      this.dataSource.data = this.filteredRows();
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.agents.getComplianceChecks(this.agentId(), this.scoreId()).subscribe({
      next: (rows) => {
        this.rows.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.rows.set([]);
        this.loading.set(false);
      },
    });
  }

  onFilterChange(): void {
    // computed() re-runs whenever its dependencies change, but ngModel fields
    // are plain properties (not signals). Force a re-read by touching a signal.
    this.rows.set([...this.rows()]);
  }

  clearFilters(): void {
    this.searchText = '';
    this.statusFilter = '';
    this.severityFilter = '';
    this.onFilterChange();
  }

  toggleExpand(row: CheckResultResponse): void {
    this.expandedRow.set(this.expandedRow() === row ? null : row);
  }

  /** Used by MatTable row-def `when` predicate for the detail row. */
  isExpansionRow = (_index: number, _row: CheckResultResponse): boolean => true;

  onFix(row: CheckResultResponse, $event: Event): void {
    $event.stopPropagation(); // don't toggle row expansion
    this.fixRequested.emit(row);
  }

  onRescan(row: CheckResultResponse, $event: Event): void {
    $event.stopPropagation();
    this.rescanRequested.emit(row);
  }

  statusIcon(status: string): string {
    switch (status) {
      case 'PASS':  return 'check_circle';
      case 'FAIL':  return 'cancel';
      case 'WARN':  return 'warning';
      case 'ERROR': return 'error_outline';
      case 'SKIP':  return 'remove_circle_outline';
      default:      return 'help_outline';
    }
  }

  statusClass(status: string): string {
    switch (status) {
      case 'PASS':  return 'status-pass';
      case 'FAIL':  return 'status-fail';
      case 'WARN':  return 'status-warn';
      case 'ERROR': return 'status-error';
      case 'SKIP':  return 'status-skip';
      default:      return '';
    }
  }
}
