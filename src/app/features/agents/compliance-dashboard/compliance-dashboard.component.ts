import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { SeverityBreakdownComponent } from '../severity-breakdown/severity-breakdown.component';
import { AgentsService } from '../services/agents.service';
import { AgentWebSocketService } from '../services/agent-websocket.service';
import {
  CheckResultResponse,
  ComplianceGaugeResponse,
  ComplianceScoreResponse,
  COMPLIANCE_FRAMEWORKS,
} from '../../../core/models';

/**
 * Tenant-wide compliance dashboard.
 *
 * Displays:
 *   - Framework selector (10 frameworks)
 *   - Gauge card (average score + grade + agent count)
 *   - Severity breakdown widget computed from failed checks
 *   - Top Failures table (cross-agent), with severity pills
 *   - "Scan All Agents" + "Generate PDF" buttons
 *
 * Auto-refreshes when a compliance event fires on the WebSocket.
 *
 * Drill-down to check-level per-agent detail happens in ComplianceTabComponent
 * (on the agent-detail page), not here — this page shows the tenant summary.
 */
@Component({
  selector: 'vy-compliance-dashboard',
  standalone: true,
  imports: [
    MatTableModule, MatButtonModule, MatIconModule, MatSelectModule, MatFormFieldModule,
    MatTooltipModule, MatProgressSpinnerModule, MatSnackBarModule,
    FormsModule, DecimalPipe,
    PageHeaderComponent, EmptyStateComponent,
    SeverityBreakdownComponent,
  ],
  templateUrl: './compliance-dashboard.component.html',
  styleUrl: './compliance-dashboard.component.scss',
})
export class ComplianceDashboardComponent implements OnInit, OnDestroy {
  private readonly agentsService = inject(AgentsService);
  private readonly ws = inject(AgentWebSocketService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroy$ = new Subject<void>();

  frameworks = COMPLIANCE_FRAMEWORKS;
  selectedFramework = 'PCI_DSS';

  readonly gauge = signal<ComplianceGaugeResponse | null>(null);
  readonly scores = signal<ComplianceScoreResponse[]>([]);
  readonly failures = signal<CheckResultResponse[]>([]);
  readonly loading = signal(true);
  readonly generating = signal(false);
  readonly triggeringScanAll = signal(false);

  /** Derived severity counts from the failures list — drives the widget. */
  readonly criticalFailed = computed(
    () => this.failures().filter(f => f.severity === 'critical').length,
  );
  readonly highFailed = computed(
    () => this.failures().filter(f => f.severity === 'high').length,
  );
  readonly mediumFailed = computed(
    () => this.failures().filter(f => f.severity === 'medium').length,
  );
  readonly lowFailed = computed(
    () => this.failures().filter(f => f.severity === 'low').length,
  );

  /** Top 10 failures for the table — already ordered by severity server-side. */
  readonly topFailures = computed(() => this.failures().slice(0, 10));

  readonly failuresColumns = ['severity', 'checkId', 'checkName', 'remediation'];

  ngOnInit(): void {
    this.loadData();
    this.ws.connect();
    this.ws.complianceEvent$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        // Any compliance command completion → refresh the gauge + failures
        this.loadData();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadData(): void {
    this.loading.set(true);
    this.agentsService.getComplianceGauge(this.selectedFramework).subscribe({
      next: (d) => this.gauge.set(d),
      error: () => this.gauge.set(null),
    });
    this.agentsService.getComplianceFailures(this.selectedFramework).subscribe({
      next: (f) => {
        this.failures.set(f);
        this.loading.set(false);
      },
      error: () => {
        this.failures.set([]);
        this.loading.set(false);
      },
    });
  }

  onFrameworkChange(): void {
    this.loadData();
  }

  generateReport(): void {
    this.generating.set(true);
    this.agentsService.generateComplianceReport(this.selectedFramework).subscribe({
      next: (res) => {
        window.open(res.downloadUrl, '_blank');
        this.generating.set(false);
      },
      error: () => {
        this.generating.set(false);
        this.snackBar.open('Failed to generate report', 'Dismiss', { duration: 5000 });
      },
    });
  }

  triggerScanAll(): void {
    if (this.triggeringScanAll()) return;
    this.triggeringScanAll.set(true);
    this.agentsService.triggerComplianceScanAll(this.selectedFramework).subscribe({
      next: (res) => {
        this.triggeringScanAll.set(false);
        this.snackBar.open(
          `Scan queued on ${res.enqueued} ${res.enqueued === 1 ? 'agent' : 'agents'}`,
          'OK',
          { duration: 5000 },
        );
      },
      error: (e) => {
        this.triggeringScanAll.set(false);
        const msg = e?.error?.message ?? 'Failed to queue scan';
        this.snackBar.open(msg, 'Dismiss', { duration: 6000 });
      },
    });
  }
}
