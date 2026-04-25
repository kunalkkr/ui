import { Component, OnInit, inject, input, signal } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { DatePipe, DecimalPipe, UpperCasePipe } from '@angular/common';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { AgentsService } from '../services/agents.service';
import { AgentAnomalyResponse } from '../../../core/models';

@Component({
  selector: 'vy-anomaly-tab',
  standalone: true,
  imports: [MatTableModule, MatButtonModule, MatIconModule, DatePipe, DecimalPipe, StatusBadgeComponent],
  templateUrl: './anomaly-tab.component.html',
  styleUrl: './anomaly-tab.component.scss',
})
export class AnomalyTabComponent implements OnInit {
  agentId = input.required<string>();
  private readonly agentsService = inject(AgentsService);
  anomalies = signal<AgentAnomalyResponse[]>([]);
  columns = ['severity', 'metricType', 'observedValue', 'baselineAvg', 'zScore', 'detectedAt', 'actions'];

  ngOnInit(): void { this.load(); }

  load(): void {
    this.agentsService.getAgentAnomalies(this.agentId()).subscribe(data => this.anomalies.set(data));
  }

  resolve(id: string): void {
    this.agentsService.resolveAnomaly(id).subscribe(() => this.load());
  }
}
