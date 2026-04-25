import { Component, OnInit, inject, input, signal } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatExpansionModule } from '@angular/material/expansion';
import { DatePipe } from '@angular/common';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { AgentsService } from '../services/agents.service';
import { IncidentResponse } from '../../../core/models';

@Component({
  selector: 'vy-incident-tab',
  standalone: true,
  imports: [MatTableModule, MatButtonModule, MatIconModule, MatExpansionModule, DatePipe, StatusBadgeComponent],
  templateUrl: './incident-tab.component.html',
  styleUrl: './incident-tab.component.scss',
})
export class IncidentTabComponent implements OnInit {
  agentId = input.required<string>();
  private readonly agentsService = inject(AgentsService);
  incidents = signal<IncidentResponse[]>([]);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.agentsService.getAgentIncidents(this.agentId()).subscribe(d => this.incidents.set(d));
  }

  resolve(id: string): void {
    this.agentsService.resolveIncident(id).subscribe(() => this.load());
  }
}
