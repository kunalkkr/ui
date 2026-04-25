import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatRadioModule } from '@angular/material/radio';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

export type RestartStrategy = 'docker_restart' | 'compose_up' | 'compose_recreate';

interface DialogData {
  serviceName: string;
  hasComposeProject: boolean;
}

interface DialogResult {
  strategy: RestartStrategy;
}

/**
 * Phase 11 Session 16 — restart strategy picker dialog.
 *
 * Three options matching the agent-side {@code DockerRestart}
 * primitive: {@code docker_restart} (default), {@code compose_up},
 * {@code compose_recreate}. The Compose strategies are only enabled
 * when the service originated from a Compose project (passed in via
 * {@code hasComposeProject}).
 */
@Component({
  selector: 'vy-restart-strategy-picker',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatRadioModule,
    MatButtonModule,
    MatIconModule,
  ],
  template: `
    <h2 mat-dialog-title>Restart {{ data.serviceName }}</h2>
    <mat-dialog-content>
      <p class="dim">Pick a restart strategy. {{ data.serviceName }} will be
        affected immediately.</p>

      <mat-radio-group [(ngModel)]="strategyValue" name="strategy" class="group">
        <mat-radio-button value="docker_restart">
          <strong>docker restart</strong>
          <div class="dim">Default. Sends SIGTERM, waits 10s, then SIGKILL.</div>
        </mat-radio-button>

        <mat-radio-button value="compose_up" [disabled]="!data.hasComposeProject">
          <strong>compose up -d</strong>
          <div class="dim">
            Re-runs <code>docker compose up -d</code> for this service. Picks up
            new image versions if they're already pulled.
          </div>
        </mat-radio-button>

        <mat-radio-button value="compose_recreate" [disabled]="!data.hasComposeProject">
          <strong>compose up -d --force-recreate</strong>
          <div class="dim warn">
            Destroys the container and creates a new one. Container-local
            data is lost — only persisted volumes survive.
          </div>
        </mat-radio-button>
      </mat-radio-group>

      @if (!data.hasComposeProject) {
        <p class="hint">
          <mat-icon>info</mat-icon>
          Compose strategies require a service that originated from
          <code>docker compose</code>. This service has no compose project
          attached.
        </p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="ref.close()">Cancel</button>
      <button mat-flat-button color="primary" (click)="confirm()">
        Restart
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    :host { display: block; }
    .group { display: flex; flex-direction: column; gap: 12px; margin-top: 12px; }
    .dim { color: var(--vy-text-muted); font-size: 11px; margin: 2px 0 0; }
    .warn { color: #b91c1c; }
    .hint { display: flex; align-items: center; gap: 4px; font-size: 11px; color: var(--vy-text-muted); margin-top: 12px; }
    .hint mat-icon { font-size: 14px; width: 14px; height: 14px; }
    code { background: var(--vy-surface-muted, #f3f4f6); padding: 1px 4px; border-radius: 3px; font-size: 11px; }
  `],
})
export class RestartStrategyPickerComponent {
  readonly data: DialogData = inject(MAT_DIALOG_DATA);
  readonly ref = inject<MatDialogRef<RestartStrategyPickerComponent, DialogResult | undefined>>(MatDialogRef);

  strategy = signal<RestartStrategy>('docker_restart');

  // Used as a plain ngModel binding — wraps the signal for FormsModule.
  // (Two-way binding on signals is awkward; expose a getter/setter pair.)
  get strategyValue(): RestartStrategy {
    return this.strategy();
  }
  set strategyValue(v: RestartStrategy) {
    this.strategy.set(v);
  }

  confirm(): void {
    this.ref.close({ strategy: this.strategy() });
  }
}
