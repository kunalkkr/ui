import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { AgentsService } from '../services/agents.service';
import { IncidentResponse } from '../../../core/models';

@Component({
  selector: 'vy-incident-list',
  standalone: true,
  imports: [MatExpansionModule, MatButtonModule, MatIconModule, DatePipe, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent],
  templateUrl: './incident-list.component.html',
  styleUrl: './incident-list.component.scss',
})
export class IncidentListComponent implements OnInit {
  private readonly agentsService = inject(AgentsService);
  private readonly router = inject(Router);
  incidents = signal<IncidentResponse[]>([]);
  loading = signal(true);

  criticalOpenCount = computed(() => this.incidents().filter(i => i.severity === 'CRITICAL' && !i.resolved).length);
  totalOpenCount = computed(() => this.incidents().filter(i => !i.resolved).length);
  totalCount = computed(() => this.incidents().length);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.agentsService.getTenantIncidents().subscribe({
      next: d => { this.incidents.set(d); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  resolve(id: string): void {
    this.agentsService.resolveIncident(id).subscribe(() => this.load());
  }

  goToAgent(agentId: string): void {
    this.router.navigate(['/agents', agentId]);
  }
}
