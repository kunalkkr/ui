import { Component, inject, OnInit, signal } from '@angular/core';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { RelativeTimePipe } from '../../../shared/pipes/relative-time.pipe';
import { ReportsService } from '../services/reports.service';
import { ToastService } from '../../../core/services/toast.service';
import { Report } from '../../../core/models';
import { GenerateReportDialogComponent } from '../generate-report-dialog/generate-report-dialog.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { Permission } from '../../../core/models/enums.model';

@Component({
  selector: 'vy-report-list',
  standalone: true,
  imports: [
    MatTableModule, MatButtonModule, MatIconModule,
    PageHeaderComponent, EmptyStateComponent, RelativeTimePipe, HasPermissionDirective,
  ],
  templateUrl: './report-list.component.html',
  styleUrl: './report-list.component.scss',
})
export class ReportListComponent implements OnInit {
  private readonly reportsService = inject(ReportsService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);

  readonly generatePermission = Permission.REPORT_GENERATE;
  displayedColumns = ['reportType', 'score', 'generatedAt', 'actions'];
  dataSource = new MatTableDataSource<Report>();
  reports = signal<Report[]>([]);
  loading = signal(true);

  ngOnInit(): void {
    this.loadData();
  }

  openGenerateDialog(): void {
    this.dialog.open(GenerateReportDialogComponent, { width: '400px' }).afterClosed().subscribe(result => {
      if (result) this.loadData();
    });
  }

  onDownload(report: Report): void {
    if (report.downloadUrl) {
      window.open(report.downloadUrl, '_blank');
      return;
    }
    if (!report.oid) return;
    this.reportsService.getDownloadUrl(report.oid).subscribe({
      next: res => window.open(res.downloadUrl, '_blank'),
      error: () => this.toast.error('Failed to get download link'),
    });
  }

  private loadData(): void {
    this.loading.set(true);
    this.reportsService.getReports().subscribe({
      next: reports => {
        this.reports.set(reports);
        this.dataSource.data = reports;
        this.loading.set(false);
      },
      error: () => { this.toast.error('Failed to load reports'); this.loading.set(false); },
    });
  }
}
