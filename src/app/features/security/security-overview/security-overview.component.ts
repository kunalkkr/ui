import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card.component';
import { SecurityGaugeComponent } from '../../dashboard/widgets/security-gauge.component';
import { FindingsListComponent } from '../findings-list/findings-list.component';
import { ScanTriggerDialogComponent } from '../scan-trigger-dialog/scan-trigger-dialog.component';
import { SecurityService } from '../services/security.service';
import { SecurityScore } from '../../../core/models';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { Permission } from '../../../core/models/enums.model';

@Component({
  selector: 'vy-security-overview',
  standalone: true,
  imports: [
    MatButtonModule, MatIconModule,
    PageHeaderComponent, KpiCardComponent, SecurityGaugeComponent, FindingsListComponent, HasPermissionDirective,
  ],
  templateUrl: './security-overview.component.html',
  styleUrl: './security-overview.component.scss',
})
export class SecurityOverviewComponent implements OnInit {
  private readonly securityService = inject(SecurityService);
  private readonly dialog = inject(MatDialog);

  readonly scanPermission = Permission.SECURITY_RUN_SCAN;
  score = signal<SecurityScore | null>(null);

  /** Return the distribution as Record<string, number> for the gauge widget */
  severityDistribution(): Record<string, number> {
    const s = this.score();
    if (!s || !s.distribution) return {};
    return s.distribution;
  }

  /** Distribution entries for iterating in the template */
  distributionEntries(): { severity: string; count: number }[] {
    const dist = this.severityDistribution();
    return Object.entries(dist).map(([severity, count]) => ({ severity, count }));
  }

  /** Total findings count derived from the distribution */
  totalFindings(): number {
    const s = this.score();
    if (!s || !s.distribution) return 0;
    return Object.values(s.distribution).reduce((sum, count) => sum + count, 0);
  }

  ngOnInit(): void {
    this.securityService.getScore().subscribe(score => this.score.set(score));
  }

  openScanDialog(): void {
    this.dialog.open(ScanTriggerDialogComponent, { width: '400px' }).afterClosed().subscribe(result => {
      if (result) this.ngOnInit();
    });
  }
}
