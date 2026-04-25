import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { RuntimePillComponent } from '../../../shared/components/runtime-pill/runtime-pill.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { AgentMetricsTabComponent } from '../agent-metrics-tab/agent-metrics-tab.component';
import { AgentCommandsTabComponent } from '../agent-commands-tab/agent-commands-tab.component';
import { AnomalyTabComponent } from '../anomaly-tab/anomaly-tab.component';
import { ComplianceTabComponent } from '../compliance-tab/compliance-tab.component';
import { IncidentTabComponent } from '../incident-tab/incident-tab.component';
import { FinopsTabComponent } from '../finops-tab/finops-tab.component';
import { EvidenceTabComponent } from '../evidence-tab/evidence-tab.component';
import { NlCommandTabComponent } from '../nl-command-tab/nl-command-tab.component';
import { ServicesTabComponent } from '../services-tab/services-tab.component';
import { DiscoveredServicesPanelComponent } from '../services-tab/discovered-services-panel.component';
import { SlaTabComponent } from '../sla-tab/sla-tab.component';
import { AgentsService } from '../services/agents.service';
import { AgentStore } from '../stores/agent.store';
import { AuthStore } from '../../../core/auth/auth.store';
import { Permission, COMMAND_TYPES } from '../../../core/models';

@Component({
  selector: 'vy-agent-detail',
  standalone: true,
  imports: [
    CommonModule,
    MatTabsModule, MatButtonModule, MatIconModule, MatTooltipModule,
    MatMenuModule, MatSnackBarModule,
    StatusBadgeComponent, RuntimePillComponent,
    AgentMetricsTabComponent, AgentCommandsTabComponent,
    AnomalyTabComponent, ComplianceTabComponent, IncidentTabComponent,
    FinopsTabComponent, EvidenceTabComponent, NlCommandTabComponent,
    ServicesTabComponent,
    DiscoveredServicesPanelComponent,
    SlaTabComponent,
  ],
  templateUrl: './agent-detail.component.html',
  styleUrl: './agent-detail.component.scss',
})
export class AgentDetailComponent implements OnInit {
  readonly store = inject(AgentStore);
  private readonly authStore = inject(AuthStore);
  private readonly agentsService = inject(AgentsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly commandTypes = COMMAND_TYPES;
  readonly issuing = signal(false);

  canDelete = this.authStore.hasPermission(Permission.AGENT_DEREGISTER);
  canRegister = this.authStore.hasPermission(Permission.AGENT_REGISTER);
  canViewAnomalies = this.authStore.hasPermission(Permission.AGENT_VIEW_ANOMALIES);
  canViewIncidents = this.authStore.hasPermission(Permission.AGENT_VIEW_INCIDENTS);
  canManageEvidence = this.authStore.hasPermission(Permission.AGENT_MANAGE_EVIDENCE);
  canNlCommand = this.authStore.hasPermission(Permission.AGENT_NL_COMMAND);

  /** Sub-tab selection inside the parent Services tab. */
  readonly servicesSubTab = signal<'monitors' | 'discovered' | 'sla'>('monitors');

  ngOnInit(): void {
    const agentId = this.route.snapshot.paramMap.get('agentId')!;
    const existing = this.store.agents().find(a => a.oid === agentId);
    if (existing) {
      this.store.selectAgent(existing);
    } else {
      this.agentsService.getStatus().subscribe(agents => {
        const agent = agents.find(a => a.oid === agentId);
        if (agent) this.store.selectAgent(agent);
        else this.router.navigate(['/agents']);
      });
    }
    this.store.loadMetricSummary(agentId);
  }

  goBack(): void {
    this.router.navigate(['/agents']);
  }

  healthTone(score: number | null | undefined): 'ok' | 'warn' | 'danger' {
    const s = score ?? 0;
    if (s >= 85) return 'ok';
    if (s >= 65) return 'warn';
    return 'danger';
  }

  /** Quick-issue a command from the hero dropdown. Reuses the same
   *  API + store flow as the Commands tab so the commands list stays
   *  in sync whichever tab the user is currently on. */
  quickIssueCommand(agentId: string, commandType: string, label: string): void {
    if (this.issuing()) return;
    this.issuing.set(true);
    this.agentsService.issueCommand({ agentId, commandType }).subscribe({
      next: () => {
        this.issuing.set(false);
        this.store.resetCommandsPagination();
        this.store.loadCommands(agentId);
        this.snackBar.open(`${label} queued`, 'OK', { duration: 3000 });
      },
      error: (e) => {
        this.issuing.set(false);
        this.snackBar.open(e?.error?.message ?? 'Failed to queue command', 'Close', { duration: 5000 });
      },
    });
  }

  confirmDelete(agentId: string): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Deregister Agent',
        message: 'This will permanently delete the agent and all its metric history.',
        confirmLabel: 'Deregister',
        warn: true,
      },
    });
    ref.afterClosed().subscribe(confirmed => {
      if (confirmed) {
        this.agentsService.deleteAgent(agentId).subscribe(() => {
          this.store.removeAgentFromList(agentId);
          this.router.navigate(['/agents']);
        });
      }
    });
  }
}
