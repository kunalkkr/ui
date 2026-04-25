import { Component, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { FormsModule } from '@angular/forms';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { HealthScoreBadgeComponent } from '../health-score-badge/health-score-badge.component';
import { RuntimePillComponent } from '../../../shared/components/runtime-pill/runtime-pill.component';
import { AgentRegisterDialogComponent } from '../agent-register-dialog/agent-register-dialog.component';
import { BulkCommandDialogComponent } from '../bulk-command-dialog/bulk-command-dialog.component';
import { AgentStore } from '../stores/agent.store';
import { AgentWebSocketService } from '../services/agent-websocket.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { Permission, AGENT_ENVIRONMENTS, AGENT_ROLES } from '../../../core/models';

@Component({
  selector: 'vy-agent-list',
  standalone: true,
  imports: [
    MatTableModule, MatPaginatorModule, MatSelectModule, MatFormFieldModule,
    MatButtonModule, MatIconModule, MatTooltipModule, MatDialogModule, FormsModule,
    PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, HealthScoreBadgeComponent,
    RuntimePillComponent,
  ],
  templateUrl: './agent-list.component.html',
  styleUrl: './agent-list.component.scss',
})
export class AgentListComponent implements OnInit, OnDestroy {
  readonly store = inject(AgentStore);
  readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly ws = inject(AgentWebSocketService);

  displayedColumns = [
    'status', 'label', 'hostname', 'runtime', 'environment', 'role',
    'healthScore', 'agentVersion', 'lastHeartbeatAgo',
  ];

  environments = AGENT_ENVIRONMENTS;
  roles = AGENT_ROLES;
  selectedEnv = signal<string | null>(null);
  selectedRole = signal<string | null>(null);

  private pollInterval: ReturnType<typeof setInterval> | null = null;

  canRegister = this.authStore.hasPermission(Permission.AGENT_REGISTER);
  canBulkCommand = this.authStore.hasPermission(Permission.AGENT_BULK_COMMAND);

  ngOnInit(): void {
    this.store.loadAgents();
    // Real-time updates via WebSocket
    this.ws.connect();
    this.ws.agentUpdate$.subscribe(update => this.store.updateAgentInList(update));
    // Fallback polling every 60s
    this.pollInterval = setInterval(() => this.store.loadAgents(), 60_000);
  }

  ngOnDestroy(): void {
    if (this.pollInterval) clearInterval(this.pollInterval);
    this.ws.disconnect();
  }

  onFilterChange(): void {
    this.store.setFilters(this.selectedEnv(), this.selectedRole());
    this.store.loadAgents();
  }

  onPageChange(event: PageEvent): void {
    this.store.setPage(event.pageIndex);
  }

  onRowClick(agent: { oid: string }): void {
    this.router.navigate(['/agents', agent.oid]);
  }

  openRegisterDialog(): void {
    const ref = this.dialog.open(AgentRegisterDialogComponent, { width: '500px' });
    ref.afterClosed().subscribe(result => {
      if (result) this.store.loadAgents();
    });
  }

  openBulkCommandDialog(): void {
    const ref = this.dialog.open(BulkCommandDialogComponent, { width: '500px' });
    ref.afterClosed().subscribe(result => {
      if (result) this.store.loadAgents();
    });
  }
}