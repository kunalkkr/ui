import { Component, OnInit, inject, input, signal } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { DecimalPipe } from '@angular/common';
import { AgentsService } from '../services/agents.service';
import { ZombieProcessResponse, FilesystemAlertResponse } from '../../../core/models';

@Component({
  selector: 'vy-finops-tab',
  standalone: true,
  imports: [MatTableModule, MatButtonModule, MatIconModule, DecimalPipe],
  templateUrl: './finops-tab.component.html',
  styleUrl: './finops-tab.component.scss',
})
export class FinopsTabComponent implements OnInit {
  agentId = input.required<string>();
  private readonly agentsService = inject(AgentsService);

  zombies = signal<ZombieProcessResponse[]>([]);
  fsAlerts = signal<FilesystemAlertResponse[]>([]);
  zombieColumns = ['processName', 'pid', 'cpuPercent', 'ramPercent', 'ramMb', 'uptimeHours', 'userName'];
  fsColumns = ['reportType', 'path', 'sizeBytes', 'growthRateMbPerDay', 'daysInactive', 'recommendation', 'actions'];

  ngOnInit(): void {
    this.agentsService.getZombieProcesses(this.agentId()).subscribe(d => this.zombies.set(d));
    this.agentsService.getFilesystemAlerts(this.agentId()).subscribe(d => this.fsAlerts.set(d));
  }

  resolveAlert(id: string): void {
    this.agentsService.resolveFilesystemAlert(id).subscribe(() => {
      this.agentsService.getFilesystemAlerts(this.agentId()).subscribe(d => this.fsAlerts.set(d));
    });
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    if (bytes < 1073741824) return (bytes / 1048576).toFixed(1) + ' MB';
    return (bytes / 1073741824).toFixed(1) + ' GB';
  }
}
