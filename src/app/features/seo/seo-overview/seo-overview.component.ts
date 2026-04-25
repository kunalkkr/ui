import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog } from '@angular/material/dialog';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { RelativeTimePipe } from '../../../shared/pipes/relative-time.pipe';
import { SeoService } from '../services/seo.service';
import { ToastService } from '../../../core/services/toast.service';
import { SeoScanResponse } from '../../../core/models';
import { SeoScanDialogComponent } from '../seo-scan-dialog/seo-scan-dialog.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { TokenService } from '../../../core/token/token.service';
import { Permission } from '../../../core/models/enums.model';

const GRADE_COLORS: Record<string, string> = {
  A: '#22c55e',
  B: '#3b82f6',
  C: '#eab308',
  D: '#f97316',
  F: '#ef4444',
};

@Component({
  selector: 'vy-seo-overview',
  standalone: true,
  imports: [
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    PageHeaderComponent,
    EmptyStateComponent,
    RelativeTimePipe,
    HasPermissionDirective,
  ],
  templateUrl: './seo-overview.component.html',
  styleUrl: './seo-overview.component.scss',
})
export class SeoOverviewComponent implements OnInit, OnDestroy {
  private readonly seoService = inject(SeoService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);
  readonly tokenService = inject(TokenService);
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  readonly scanPermission = Permission.SEO_SCAN;
  readonly Permission = Permission;

  displayedColumns = [
    'url', 'performanceScore', 'seoScore',
    'headersScore', 'headersGrade', 'sslValid', 'scanDate', 'actions',
  ];

  dataSource = new MatTableDataSource<SeoScanResponse>();
  results = signal<SeoScanResponse[]>([]);
  loading = signal(true);

  latestScan = computed(() => {
    const list = this.results();
    return list.length > 0 ? list[0] : null;
  });

  ngOnInit(): void {
    this.loadData();
  }

  ngOnDestroy(): void {
    this.stopPolling();
  }

  openScanDialog(): void {
    this.dialog
      .open(SeoScanDialogComponent, { width: '460px', autoFocus: 'first-tabbable' })
      .afterClosed()
      .subscribe(result => {
        if (result) this.loadData();
      });
  }

  /** True only if scores are 0 AND the scan is recent (< 5 min old). */
  isProcessing(scan: SeoScanResponse): boolean {
    if (scan.performanceScore !== 0 || scan.seoScore !== 0) return false;
    const scanAge = Date.now() - new Date(scan.scanDate).getTime();
    return scanAge < 5 * 60 * 1000; // 5 minutes
  }

  /** Scan has 0 scores but is too old to still be processing — worker failed. */
  isFailed(scan: SeoScanResponse): boolean {
    return scan.performanceScore === 0 && scan.seoScore === 0 && !this.isProcessing(scan);
  }

  getScoreClass(score: number): string {
    if (score >= 80) return 'good';
    if (score >= 50) return 'average';
    return 'poor';
  }

  getValueClass(score: number): string {
    if (score >= 80) return 'value--good';
    if (score >= 50) return 'value--average';
    return 'value--poor';
  }

  getGradeColor(grade: string): string {
    return GRADE_COLORS[grade] || '#6b7280';
  }

  getSslStatusKey(scan: SeoScanResponse): string {
    if (!scan.sslValid || scan.sslDaysRemaining === null) return 'invalid';
    if (scan.sslDaysRemaining < 7) return 'critical';
    if (scan.sslDaysRemaining < 30) return 'warning';
    return 'valid';
  }

  getSslLabel(scan: SeoScanResponse): string {
    if (!scan.sslValid || scan.sslDaysRemaining === null) return 'Invalid / Not found';
    if (scan.sslDaysRemaining < 7) return `Expiring in ${scan.sslDaysRemaining}d!`;
    if (scan.sslDaysRemaining < 30) return `Expiring soon (${scan.sslDaysRemaining}d)`;
    return `Valid (${scan.sslDaysRemaining} days left)`;
  }

  loadData(): void {
    this.loading.set(true);
    this.seoService.getHistory().subscribe({
      next: data => {
        this.results.set(data);
        this.dataSource.data = data;
        this.loading.set(false);

        // Auto-poll if any scan is still processing
        const hasProcessing = data.some(scan => this.isProcessing(scan));
        if (hasProcessing) {
          this.startPolling();
        } else {
          this.stopPolling();
        }
      },
      error: () => {
        this.toast.error('Failed to load SEO history');
        this.loading.set(false);
        this.stopPolling();
      },
    });
  }

  private startPolling(): void {
    if (this.pollTimer) return; // already polling
    this.pollTimer = setInterval(() => {
      this.seoService.getHistory().subscribe({
        next: data => {
          this.results.set(data);
          this.dataSource.data = data;
          const hasProcessing = data.some(scan => this.isProcessing(scan));
          if (!hasProcessing) {
            this.stopPolling();
          }
        },
      });
    }, 15_000); // poll every 15 seconds
  }

  rescan(scanId: string): void {
    this.seoService.rescan(scanId).subscribe({
      next: () => {
        this.toast.success('Rescan initiated — headers & SSL ready, Lighthouse processing');
        this.loadData();
      },
      error: () => this.toast.error('Failed to trigger rescan'),
    });
  }

  deleteScan(scan: SeoScanResponse): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        data: {
          title: 'Delete Scan',
          message: `Delete scan result for ${scan.url}?`,
          confirmLabel: 'Delete',
          warn: true,
        } as ConfirmDialogData,
      })
      .afterClosed()
      .subscribe(confirmed => {
        if (confirmed) {
          this.seoService.deleteScan(scan.oid).subscribe({
            next: () => {
              this.toast.success('Scan deleted');
              this.loadData();
            },
            error: () => this.toast.error('Failed to delete scan'),
          });
        }
      });
  }

  private stopPolling(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }
}
