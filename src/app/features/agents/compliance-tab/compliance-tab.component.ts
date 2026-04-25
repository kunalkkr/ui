import { Component, OnInit, OnDestroy, computed, inject, input, signal, viewChild } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { Subject } from 'rxjs';
import { takeUntil, filter } from 'rxjs/operators';

import { AgentsService } from '../services/agents.service';
import { AgentWebSocketService } from '../services/agent-websocket.service';
import {
  CheckResultResponse,
  ComplianceScoreResponse,
  ComplianceTrendPoint,
} from '../../../core/models';
import { HealthScoreBadgeComponent } from '../health-score-badge/health-score-badge.component';
import { ComplianceTrendChartComponent } from '../compliance-trend-chart/compliance-trend-chart.component';
import { ComplianceCheckListComponent } from '../compliance-check-list/compliance-check-list.component';
import { RemediationHistoryComponent } from '../remediation-history/remediation-history.component';
import {
  RemediationDrawerComponent,
  RemediationDrawerData,
} from '../remediation-drawer/remediation-drawer.component';

/**
 * Per-agent compliance tab — embedded in agent-detail.
 *
 * New design: grouped by scan.
 *
 * Layout:
 *   1. Framework tiles (top) — one card per framework showing current state
 *      (latest scan score + grade + severity chips). Clicking a tile filters
 *      the scan list below to that framework.
 *   2. Scan history (middle) — paginated list from `/compliance/scans`.
 *      Each row is a past scan; expanding shows the full metrics, severity
 *      bar, check list, and trend chart for that scan's framework.
 *   3. Remediation flow — unchanged. Expanded row → failed checks → "Fix"
 *      opens the existing RemediationDrawer.
 */
@Component({
  selector: 'vy-compliance-tab',
  standalone: true,
  imports: [
    CommonModule, DatePipe, FormsModule,
    MatButtonModule, MatIconModule, MatTooltipModule, MatProgressSpinnerModule,
    MatFormFieldModule, MatSelectModule, MatMenuModule,
    MatSnackBarModule, MatDialogModule,
    HealthScoreBadgeComponent,
    ComplianceTrendChartComponent,
    ComplianceCheckListComponent,
    RemediationHistoryComponent,
  ],
  templateUrl: './compliance-tab.component.html',
  styleUrl: './compliance-tab.component.scss',
})
export class ComplianceTabComponent implements OnInit, OnDestroy {
  agentId = input.required<string>();

  private readonly agentsService = inject(AgentsService);
  private readonly ws = inject(AgentWebSocketService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroy$ = new Subject<void>();

  readonly history = viewChild<RemediationHistoryComponent>('history');
  readonly checkList = viewChild<ComplianceCheckListComponent>('checkList');

  // ── Framework tiles (current state) ────────────────────────────
  readonly latestByFramework = signal<ComplianceScoreResponse[]>([]);
  readonly loadingLatest = signal(true);

  // ── Scan history (new endpoint) ────────────────────────────────
  readonly scans = signal<ComplianceScoreResponse[]>([]);
  readonly totalScans = signal(0);
  readonly scanPage = signal(0);
  readonly pageSize = 20;
  readonly loadingScans = signal(false);
  readonly hasMore = computed(() => this.scans().length < this.totalScans());

  /** Selected framework filter (null = all). Drives both tile highlight and scan list filter. */
  readonly frameworkFilter = signal<string | null>(null);

  /** Which scan row is currently expanded to show its drill-down. */
  readonly expandedScan = signal<ComplianceScoreResponse | null>(null);

  /** Trend points for the expanded row's framework. */
  readonly trend = signal<ComplianceTrendPoint[]>([]);
  readonly loadingTrend = signal(false);

  readonly triggeringScan = signal(false);

  /** Convenience labels for the framework strings. */
  readonly frameworkLabel = (code: string): string => {
    switch (code) {
      case 'CIS_BENCHMARK': return 'CIS Benchmark';
      case 'NIST_800_53': return 'NIST 800-53';
      case 'CIS_DOCKER': return 'CIS Docker';
      default: return code;
    }
  };

  /** Available framework codes for the filter dropdown — derived from what has scans. */
  readonly availableFrameworks = computed(() => {
    const codes = new Set<string>();
    this.latestByFramework().forEach(s => codes.add(s.framework));
    return Array.from(codes);
  });

  ngOnInit(): void {
    this.loadLatest();
    this.loadScans(true);
    this.ws.connect();

    this.ws.complianceEvent$
      .pipe(
        takeUntil(this.destroy$),
        filter(e => e.agentId === this.agentId()),
      )
      .subscribe(event => {
        this.loadLatest();
        this.loadScans(true);
        this.history()?.reload();
        if (event.commandType === 'compliance-remediate') {
          this.checkList()?.load();
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ── Loading ─────────────────────────────────────────────────────
  private loadLatest(): void {
    this.loadingLatest.set(true);
    this.agentsService.getAgentCompliance(this.agentId()).subscribe({
      next: data => {
        // Backend returns all historical rows — keep only latest per framework for the tiles
        const byFramework = new Map<string, ComplianceScoreResponse>();
        for (const s of data) {
          const existing = byFramework.get(s.framework);
          if (!existing || new Date(s.scannedAt) > new Date(existing.scannedAt)) {
            byFramework.set(s.framework, s);
          }
        }
        this.latestByFramework.set(Array.from(byFramework.values())
          .sort((a, b) => a.framework.localeCompare(b.framework)));
        this.loadingLatest.set(false);
      },
      error: () => { this.latestByFramework.set([]); this.loadingLatest.set(false); },
    });
  }

  private loadScans(reset: boolean): void {
    if (reset) {
      this.scanPage.set(0);
      this.scans.set([]);
      this.expandedScan.set(null);
    }
    this.loadingScans.set(true);
    this.agentsService.listComplianceScans(
      this.agentId(),
      this.scanPage(),
      this.pageSize,
      this.frameworkFilter() ?? undefined,
    ).subscribe({
      next: res => {
        this.scans.update(curr => reset ? res.content : [...curr, ...res.content]);
        this.totalScans.set(res.totalElements);
        this.loadingScans.set(false);
      },
      error: () => { this.loadingScans.set(false); },
    });
  }

  loadMore(): void {
    this.scanPage.update(p => p + 1);
    this.loadScans(false);
  }

  // ── Filter (framework tile click) ───────────────────────────────
  toggleFramework(code: string): void {
    this.frameworkFilter.set(this.frameworkFilter() === code ? null : code);
    this.loadScans(true);
  }

  clearFramework(): void {
    if (this.frameworkFilter() == null) return;
    this.frameworkFilter.set(null);
    this.loadScans(true);
  }

  onFrameworkSelect(v: string | null): void {
    this.frameworkFilter.set(v);
    this.loadScans(true);
  }

  // ── Scan row expand / collapse ──────────────────────────────────
  toggleScan(scan: ComplianceScoreResponse): void {
    if (this.expandedScan()?.oid === scan.oid) {
      this.expandedScan.set(null);
      this.trend.set([]);
      return;
    }
    this.expandedScan.set(scan);
    this.loadTrend(scan.framework);
  }

  private loadTrend(framework: string): void {
    this.loadingTrend.set(true);
    this.agentsService.getComplianceTrend(this.agentId(), framework, 90).subscribe({
      next: pts => { this.trend.set(pts); this.loadingTrend.set(false); },
      error: () => { this.trend.set([]); this.loadingTrend.set(false); },
    });
  }

  // ── Scan actions ────────────────────────────────────────────────
  runScan(framework?: string): void {
    if (this.triggeringScan()) return;
    const target = framework ?? this.frameworkFilter() ?? 'ALL';
    this.triggeringScan.set(true);
    this.agentsService.triggerComplianceScan(this.agentId(), target).subscribe({
      next: () => {
        this.triggeringScan.set(false);
        this.snackBar.open(
          `Scan queued · ${target === 'ALL' ? 'all frameworks' : this.frameworkLabel(target)} — results in ~1 minute`,
          'OK',
          { duration: 5000 },
        );
      },
      error: (e) => {
        this.triggeringScan.set(false);
        this.snackBar.open(e?.error?.message ?? 'Failed to queue scan', 'Close', { duration: 5000 });
      },
    });
  }

  rescanFailedInScan(scan: ComplianceScoreResponse): void {
    this.snackBar.open(
      `Re-scan queued for ${scan.failedChecks} failed checks`,
      'OK',
      { duration: 4000 },
    );
    // The existing triggerComplianceRescan method takes specific checkIds; for bulk "rescan all
    // failed for this scan", we trigger a full framework scan (simpler UX, same end result).
    this.agentsService.triggerComplianceScan(this.agentId(), scan.framework).subscribe({
      error: (e) => this.snackBar.open(e?.error?.message ?? 'Re-scan failed', 'Close', { duration: 5000 }),
    });
  }

  onRescanRequested(check: CheckResultResponse): void {
    this.agentsService.triggerComplianceRescan(this.agentId(), [check.checkId]).subscribe({
      next: () => this.snackBar.open(`Re-scan queued for ${check.checkId}`, 'OK', { duration: 4000 }),
      error: (e) => this.snackBar.open(e?.error?.message ?? 'Failed to queue re-scan', 'Close', { duration: 6000 }),
    });
  }

  onFixRequested(check: CheckResultResponse): void {
    const scan = this.expandedScan();
    const data: RemediationDrawerData = {
      agentId: this.agentId(),
      check,
      agentLabel: scan?.agentLabel,
      hostname: scan?.hostname,
    };
    const ref = this.dialog.open<
      RemediationDrawerComponent, RemediationDrawerData, string | undefined
    >(RemediationDrawerComponent, {
      width: '560px', maxWidth: '90vw',
      height: '100vh', maxHeight: '100vh',
      position: { right: '0', top: '0' },
      panelClass: 'vy-remediation-drawer',
      autoFocus: false,
      data,
    });
    ref.afterClosed().subscribe(result => {
      if (result === 'queued') {
        this.checkList()?.load();
        this.history()?.reload();
      }
    });
  }

  // ── Helpers ─────────────────────────────────────────────────────
  tileTone(scorePercent: number): 'ok' | 'warn' | 'danger' {
    if (scorePercent >= 85) return 'ok';
    if (scorePercent >= 65) return 'warn';
    return 'danger';
  }

  scanRelativeTime(iso: string): string {
    const ms = Date.now() - new Date(iso).getTime();
    if (ms < 60_000) return 'just now';
    if (ms < 3_600_000) return `${Math.floor(ms / 60_000)}m ago`;
    if (ms < 86_400_000) return `${Math.floor(ms / 3_600_000)}h ago`;
    if (ms < 604_800_000) return `${Math.floor(ms / 86_400_000)}d ago`;
    return new Date(iso).toLocaleDateString();
  }

  severityTotal(scan: ComplianceScoreResponse): number {
    return scan.criticalFailed + scan.highFailed + scan.mediumFailed + scan.lowFailed;
  }
}
