import { Component, OnInit, inject, signal } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { DatePipe, JsonPipe } from '@angular/common';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { AgentsService } from '../services/agents.service';
import { AuditLogResponse, AUDIT_ACTIONS } from '../../../core/models';

@Component({
  selector: 'vy-audit-log',
  standalone: true,
  imports: [
    MatTableModule, MatPaginatorModule, MatSelectModule, MatFormFieldModule,
    MatInputModule, FormsModule, DatePipe, JsonPipe,
    PageHeaderComponent, EmptyStateComponent,
  ],
  templateUrl: './audit-log.component.html',
  styleUrl: './audit-log.component.scss',
})
export class AuditLogComponent implements OnInit {
  private readonly agentsService = inject(AgentsService);

  logs = signal<AuditLogResponse[]>([]);
  totalElements = signal(0);
  loading = signal(true);
  actions = AUDIT_ACTIONS;
  actionFilter = '';
  page = 0;
  size = 50;
  columns = ['action', 'resourceType', 'resourceId', 'ipAddress', 'performedAt', 'details'];

  ngOnInit(): void { this.load(); }

  load(): void {
    if (this.logs().length === 0) this.loading.set(true);
    const params: any = { page: this.page, size: this.size };
    if (this.actionFilter) params.action = this.actionFilter;

    this.agentsService.getAuditLogs(params).subscribe({
      next: (res: any) => {
        this.logs.set(res.content || []);
        this.totalElements.set(res.totalElements || 0);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onFilterChange(): void { this.page = 0; this.load(); }

  onPageChange(event: PageEvent): void {
    this.page = event.pageIndex;
    this.size = event.pageSize;
    this.load();
  }
}
