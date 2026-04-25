import { Component, inject, OnInit, signal } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { SeverityBadgeComponent } from '../../../shared/components/severity-badge/severity-badge.component';
import { CloudProviderIconComponent } from '../../../shared/components/cloud-provider-icon/cloud-provider-icon.component';
import { TruncatePipe } from '../../../shared/pipes/truncate.pipe';
import { SecurityService } from '../services/security.service';
import { SecurityFinding } from '../../../core/models';

@Component({
  selector: 'vy-findings-list',
  standalone: true,
  imports: [
    MatTableModule, MatSelectModule, MatFormFieldModule, MatIconModule, MatPaginatorModule,
    SeverityBadgeComponent, CloudProviderIconComponent, TruncatePipe,
  ],
  templateUrl: './findings-list.component.html',
  styleUrl: './findings-list.component.scss',
})
export class FindingsListComponent implements OnInit {
  private readonly securityService = inject(SecurityService);

  displayedColumns = ['severity', 'title', 'provider', 'resourceId', 'detectedAt'];
  findings = signal<SecurityFinding[]>([]);
  totalElements = signal(0);
  severityFilter = '';
  page = 0;
  size = 20;

  ngOnInit(): void {
    this.load();
  }

  onSeverityFilter(severity: string): void {
    this.severityFilter = severity;
    this.page = 0;
    this.load();
  }

  onPageChange(event: PageEvent): void {
    this.page = event.pageIndex;
    this.size = event.pageSize;
    this.load();
  }

  private load(): void {
    this.securityService.getFindings(this.page, this.size, this.severityFilter || undefined).subscribe(res => {
      this.findings.set(res.content);
      this.totalElements.set(res.totalElements);
    });
  }
}
