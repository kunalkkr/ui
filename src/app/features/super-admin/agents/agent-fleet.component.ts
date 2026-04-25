import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SuperAdminService } from '../services/super-admin.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

interface AgentRow {
  oid?: string;
  label?: string;
  hostname?: string;
  tenantId?: string;
  tenantName?: string;
  status?: string;
  online?: boolean;
  lastHeartbeat?: string;
  lastHeartbeatAt?: string;
  runtimeMode?: string;
  [key: string]: unknown;
}

@Component({
  selector: 'vy-agent-fleet',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule,
    MatTooltipModule, MatPaginatorModule, MatProgressSpinnerModule, MatSnackBarModule,
    PageHeaderComponent, EmptyStateComponent,
  ],
  templateUrl: './agent-fleet.component.html',
  styleUrl: './agent-fleet.component.scss',
})
export class AgentFleetComponent implements OnInit {
  private readonly service = inject(SuperAdminService);
  private readonly snackBar = inject(MatSnackBar);

  agents = signal<AgentRow[]>([]);
  totalElements = signal(0);
  loading = signal(true);
  tenantFilter = '';
  page = 0;
  pageSize = 20;
  selected = signal<AgentRow | null>(null);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.service.getAgents({ page: this.page, size: this.pageSize }, this.tenantFilter || undefined).subscribe({
      next: res => { this.agents.set(res.content as AgentRow[]); this.totalElements.set(res.totalElements); this.loading.set(false); },
      error: () => { this.loading.set(false); this.snackBar.open('Failed to load agents', 'Close', { duration: 3000 }); },
    });
  }

  applyFilter(): void { this.page = 0; this.load(); }
  onPage(e: PageEvent): void { this.page = e.pageIndex; this.pageSize = e.pageSize; this.load(); }

  statusOf(a: AgentRow): { label: string; class: string } {
    const s = String(a.status || '').toUpperCase();
    if (s === 'ONLINE' || a.online === true) return { label: 'ONLINE', class: 'chip-success' };
    if (s === 'DEGRADED') return { label: 'DEGRADED', class: 'chip-warn' };
    if (s === 'OFFLINE' || a.online === false) return { label: 'OFFLINE', class: 'chip-muted' };
    return { label: s || 'UNKNOWN', class: 'chip-muted' };
  }

  selectAgent(a: AgentRow): void {
    this.selected.set(this.selected() === a ? null : a);
  }

  lastHeartbeat(a: AgentRow): string {
    return String(a.lastHeartbeat || a.lastHeartbeatAt || '—');
  }
}
