import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RemediationInfo } from '../../../core/models';

export interface RemediationConfirmData {
  agentLabel: string;
  hostname: string;
  info: RemediationInfo;
}

/**
 * Nested confirmation dialog opened from the RemediationDrawer before an
 * auto-fix is actually applied. Shows the agent/host, check identity,
 * risk level, description, and any warnings the agent catalog declared.
 *
 * Returns `true` to the caller if the user clicks "Confirm & Apply",
 * `false` / undefined otherwise.
 */
@Component({
  selector: 'vy-remediation-confirm',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <h2 mat-dialog-title>
      <mat-icon class="warn-icon">warning_amber</mat-icon>
      Apply Remediation?
    </h2>

    <mat-dialog-content>
      <dl class="meta">
        <dt>Agent</dt>
        <dd>
          <strong>{{ data.agentLabel }}</strong>
          @if (data.hostname) {
            <span class="dim">({{ data.hostname }})</span>
          }
        </dd>

        <dt>Check</dt>
        <dd>{{ data.info.checkName }}</dd>

        <dt>Action ID</dt>
        <dd><code>{{ data.info.actionId }}</code></dd>

        <dt>Risk</dt>
        <dd>
          <span class="risk risk-{{ data.info.risk }}">{{ data.info.risk }}</span>
        </dd>
      </dl>

      <h4>What will happen</h4>
      <p>{{ data.info.description }}</p>

      @if (data.info.warnings.length > 0) {
        <h4>Warnings</h4>
        <ul class="warnings">
          @for (w of data.info.warnings; track w) {
            <li>{{ w }}</li>
          }
        </ul>
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button (click)="dialogRef.close(false)">Cancel</button>
      <button mat-flat-button color="warn"
              (click)="dialogRef.close(true)"
              cdkFocusInitial>
        Confirm &amp; Apply
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    :host { display: block; min-width: 420px; max-width: 520px; }
    h2 { display: flex; align-items: center; gap: 8px; margin: 0; }
    .warn-icon { color: #f59e0b; vertical-align: middle; }

    .meta {
      display: grid;
      grid-template-columns: 90px 1fr;
      gap: 6px 14px;
      font-size: 13px;
      margin: 0 0 16px;
    }
    .meta dt { color: var(--vy-text-muted); margin: 0; }
    .meta dd { margin: 0; color: var(--vy-text-primary); }
    .meta code {
      font-family: ui-monospace, Menlo, "SF Mono", monospace;
      font-size: 11px;
      background: rgba(148, 163, 184, 0.12);
      padding: 2px 6px;
      border-radius: 3px;
    }
    .dim { color: var(--vy-text-muted); margin-left: 6px; }

    .risk {
      display: inline-block;
      padding: 2px 10px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    .risk-low    { background: #dcfce7; color: #166534; }
    .risk-medium { background: #fef3c7; color: #92400e; }
    .risk-high   { background: #fee2e2; color: #991b1b; }
    .risk-manual { background: #e5e7eb; color: #374151; }

    h4 {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--vy-text-muted);
      margin: 12px 0 4px;
    }

    mat-dialog-content p {
      margin: 0 0 8px;
      font-size: 13px;
      color: var(--vy-text-primary);
      line-height: 1.5;
    }

    .warnings {
      margin: 0;
      padding-left: 20px;
    }
    .warnings li {
      color: #b45309;
      font-size: 12px;
      margin-bottom: 4px;
    }
  `],
})
export class RemediationConfirmComponent {
  readonly dialogRef = inject<MatDialogRef<RemediationConfirmComponent, boolean>>(MatDialogRef);
  readonly data: RemediationConfirmData = inject(MAT_DIALOG_DATA);
}
