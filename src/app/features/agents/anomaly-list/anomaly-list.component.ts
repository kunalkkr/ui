import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe, UpperCasePipe } from '@angular/common';
import { Router } from '@angular/router';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { AgentsService } from '../services/agents.service';
import { AgentAnomalyResponse } from '../../../core/models';

@Component({
  selector: 'vy-anomaly-list',
  standalone: true,
  imports: [
    MatTableModule, MatButtonModule, MatIconModule, MatSelectModule,
    MatFormFieldModule, FormsModule, DatePipe, DecimalPipe,
    PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent,
  ],
  templateUrl: './anomaly-list.component.html',
  styleUrl: './anomaly-list.component.scss',
})
export class AnomalyListComponent implements OnInit {
  private readonly agentsService = inject(AgentsService);
  private readonly router = inject(Router);

  anomalies = signal<AgentAnomalyResponse[]>([]);
  loading = signal(true);
  severityFilter = signal<string | null>(null);

  displayedColumns = ['severity', 'agentLabel', 'hostname', 'metricType', 'observedValue', 'baselineAvg', 'zScore', 'detectedAt', 'actions'];

  criticalCount = computed(() => this.anomalies().filter(a => a.severity === 'critical').length);
  warningCount = computed(() => this.anomalies().filter(a => a.severity === 'warning').length);
  totalCount = computed(() => this.anomalies().length);

  get filteredAnomalies(): AgentAnomalyResponse[] {
    const filter = this.severityFilter();
    if (!filter) return this.anomalies();
    return this.anomalies().filter(a => a.severity === filter);
  }

  ngOnInit(): void {
    this.loadAnomalies();
  }

  loadAnomalies(): void {
    this.loading.set(true);
    this.agentsService.getTenantAnomalies().subscribe({
      next: data => { this.anomalies.set(data); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  resolveAnomaly(anomalyId: string): void {
    this.agentsService.resolveAnomaly(anomalyId).subscribe(() => this.loadAnomalies());
  }

  goToAgent(agentId: string): void {
    this.router.navigate(['/agents', agentId]);
  }
}
