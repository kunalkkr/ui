import { Component, OnInit, inject, input, signal } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { DatePipe } from '@angular/common';
import { AgentsService } from '../services/agents.service';
import { EvidenceResponse } from '../../../core/models';

@Component({
  selector: 'vy-evidence-tab',
  standalone: true,
  imports: [MatTableModule, MatButtonModule, MatIconModule, DatePipe],
  templateUrl: './evidence-tab.component.html',
  styleUrl: './evidence-tab.component.scss',
})
export class EvidenceTabComponent implements OnInit {
  agentId = input.required<string>();
  private readonly agentsService = inject(AgentsService);
  evidence = signal<EvidenceResponse[]>([]);
  columns = ['evidenceType', 'scanCategory', 'fileSize', 'contentType', 'capturedAt', 'actions'];

  ngOnInit(): void {
    this.agentsService.getAgentEvidence(this.agentId()).subscribe(data => this.evidence.set(data));
  }

  download(evidenceId: string): void {
    this.agentsService.getEvidenceDownloadUrl(evidenceId).subscribe(res => {
      window.open(res.downloadUrl, '_blank');
    });
  }

  formatSize(bytes: number | null): string {
    if (!bytes) return '-';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }
}
