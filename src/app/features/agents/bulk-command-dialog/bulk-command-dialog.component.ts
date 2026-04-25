import { Component, inject, signal } from '@angular/core';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { AgentsService } from '../services/agents.service';
import { COMMAND_TYPES, AGENT_ENVIRONMENTS, AGENT_ROLES, BulkCommandResponse } from '../../../core/models';

@Component({
  selector: 'vy-bulk-command-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule, MatSelectModule, MatFormFieldModule, MatInputModule, FormsModule],
  templateUrl: './bulk-command-dialog.component.html',
  styleUrl: './bulk-command-dialog.component.scss',
})
export class BulkCommandDialogComponent {
  private readonly agentsService = inject(AgentsService);
  readonly dialogRef = inject(MatDialogRef<BulkCommandDialogComponent>);

  commandTypes = COMMAND_TYPES;
  environments = AGENT_ENVIRONMENTS;
  roles = AGENT_ROLES;

  commandType = '';
  payload = '';
  environment = '';
  role = '';
  sending = signal(false);
  result = signal<BulkCommandResponse | null>(null);

  send(): void {
    if (!this.commandType) return;
    this.sending.set(true);
    this.agentsService.issueBulkCommand({
      commandType: this.commandType,
      payload: this.payload || undefined,
      environment: this.environment || undefined,
      role: this.role || undefined,
    }).subscribe({
      next: res => { this.result.set(res); this.sending.set(false); },
      error: () => this.sending.set(false),
    });
  }
}
