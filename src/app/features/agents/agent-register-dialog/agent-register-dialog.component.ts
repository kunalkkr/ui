import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Clipboard, ClipboardModule } from '@angular/cdk/clipboard';
import { AgentsService } from '../services/agents.service';
import { AgentRegisterResponse, AGENT_ENVIRONMENTS, AGENT_ROLES } from '../../../core/models';

@Component({
  selector: 'vy-agent-register-dialog',
  standalone: true,
  imports: [
    FormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatIconModule, MatSnackBarModule, ClipboardModule,
  ],
  template: `
    <h2 mat-dialog-title>Register New Agent</h2>
    <mat-dialog-content>
      @if (!result()) {
        <mat-form-field appearance="outline" class="w-full mb-2">
          <mat-label>Label</mat-label>
          <input matInput [(ngModel)]="label" placeholder="e.g., prod-web-01" required />
        </mat-form-field>
        <mat-form-field appearance="outline" class="w-full mb-2">
          <mat-label>OS Type</mat-label>
          <input matInput [(ngModel)]="osType" placeholder="e.g., Ubuntu 22.04" />
        </mat-form-field>
        <div class="flex gap-2 mb-2">
          <mat-form-field appearance="outline" class="flex-1">
            <mat-label>Environment</mat-label>
            <mat-select [(ngModel)]="environment">
              @for (env of environments; track env.value) {
                <mat-option [value]="env.value">{{ env.label }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" class="flex-1">
            <mat-label>Role</mat-label>
            <mat-select [(ngModel)]="role">
              @for (r of roles; track r.value) {
                <mat-option [value]="r.value">{{ r.label }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        </div>
      } @else {
        <div class="mb-4">
          <p class="text-sm mb-2 font-medium" style="color: var(--vy-warning);">
            Copy the API key now — it will not be shown again.
          </p>
          <div class="p-3 rounded font-mono text-sm break-all mb-3"
               style="background: var(--vy-bg-elevated);">
            <strong>API Key:</strong> {{ result()!.apiKey }}
            <button mat-icon-button (click)="copy(result()!.apiKey)">
              <mat-icon>content_copy</mat-icon>
            </button>
          </div>
          <div class="p-3 rounded font-mono text-xs break-all"
               style="background: var(--vy-bg-elevated);">
            <strong>Install Command:</strong><br/>{{ result()!.installCommand }}
            <button mat-icon-button (click)="copy(result()!.installCommand)">
              <mat-icon>content_copy</mat-icon>
            </button>
          </div>
        </div>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      @if (!result()) {
        <button mat-button mat-dialog-close>Cancel</button>
        <button mat-flat-button color="primary" (click)="register()" [disabled]="!label || submitting()">
          {{ submitting() ? 'Registering...' : 'Register' }}
        </button>
      } @else {
        <button mat-flat-button color="primary" [mat-dialog-close]="true">Done</button>
      }
    </mat-dialog-actions>
  `,
})
export class AgentRegisterDialogComponent {
  private readonly agentsService = inject(AgentsService);
  private readonly clipboard = inject(Clipboard);
  private readonly snackBar = inject(MatSnackBar);

  environments = AGENT_ENVIRONMENTS;
  roles = AGENT_ROLES;

  label = '';
  osType = '';
  environment = 'production';
  role = 'general';
  submitting = signal(false);
  result = signal<AgentRegisterResponse | null>(null);

  register(): void {
    this.submitting.set(true);
    this.agentsService.register({
      label: this.label,
      osType: this.osType || undefined,
      environment: this.environment,
      role: this.role,
    }).subscribe({
      next: res => { this.result.set(res); this.submitting.set(false); },
      error: () => this.submitting.set(false),
    });
  }

  copy(text: string): void {
    this.clipboard.copy(text);
    this.snackBar.open('Copied to clipboard', '', { duration: 2000 });
  }
}
