import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  MAT_DIALOG_DATA, MatDialogRef, MatDialogModule, MatDialog,
} from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

import { AgentsService } from '../services/agents.service';
import { CheckResultResponse, RemediationInfo } from '../../../core/models';
import {
  RemediationConfirmComponent,
  RemediationConfirmData,
} from '../remediation-confirm/remediation-confirm.component';

export interface RemediationDrawerData {
  agentId: string;
  check: CheckResultResponse;
  agentLabel?: string;
  hostname?: string;
}

/**
 * Right-side drawer showing full detail for a failed check + remediation
 * metadata (fetched from {@code agents.getRemediationInfo}).
 *
 * When the user clicks "Apply Auto-Fix":
 *   1. Opens RemediationConfirmComponent as a nested MatDialog
 *   2. If the user confirms, calls {@code agents.applyRemediation(...)}
 *   3. On success → snackbar "Remediation queued — agent will report back"
 *      and closes this drawer with {@code 'queued'} as the result
 *   4. On error → snackbar with the backend error, drawer stays open
 *
 * Opened from ComplianceCheckListComponent's {@code fixRequested} event by
 * the parent dashboard/tab, e.g.:
 *
 * <pre>
 *   this.dialog.open(RemediationDrawerComponent, {
 *     width: '560px',
 *     position: { right: '0', top: '0' },
 *     height: '100vh',
 *     panelClass: 'vy-remediation-drawer',
 *     data: { agentId, check, agentLabel, hostname },
 *   });
 * </pre>
 */
@Component({
  selector: 'vy-remediation-drawer',
  standalone: true,
  imports: [
    CommonModule, MatDialogModule, MatButtonModule, MatIconModule,
    MatProgressSpinnerModule, MatSnackBarModule,
  ],
  template: `
    <div class="drawer">
      <!-- ===== Header ===== -->
      <header>
        <div class="header-text">
          <h2 [title]="data.check.checkName">{{ data.check.checkName }}</h2>
          <code>{{ data.check.checkId }}</code>
        </div>
        <button mat-icon-button (click)="close()" aria-label="Close">
          <mat-icon>close</mat-icon>
        </button>
      </header>

      <!-- ===== Status / severity pills ===== -->
      <section class="status-bar">
        <span class="pill sev-{{ data.check.severity }}">{{ data.check.severity }}</span>
        <span class="pill st-{{ data.check.status.toLowerCase() }}">{{ data.check.status }}</span>
        @if (data.agentLabel) {
          <span class="agent-meta">on {{ data.agentLabel }}</span>
        }
      </section>

      <!-- ===== Check detail from the scan ===== -->
      @if (data.check.detail) {
        <section>
          <h3>Detail</h3>
          <p>{{ data.check.detail }}</p>
        </section>
      }

      @if (data.check.evidence) {
        <section>
          <h3>Evidence</h3>
          <pre class="evidence">{{ data.check.evidence }}</pre>
        </section>
      }

      <!-- ===== Remediation metadata loaded from the backend ===== -->
      @if (loading()) {
        <div class="state-wrap">
          <mat-spinner diameter="28"></mat-spinner>
          <p>Loading remediation info…</p>
        </div>
      } @else if (info()) {
        @let i = info()!;
        <section class="remediation">
          <h3>Remediation</h3>
          <p>{{ i.description }}</p>

          @if (i.autoFixAvailable) {
            <div class="auto-fix">
              <span class="risk risk-{{ i.risk }}">Risk: {{ i.risk }}</span>
              <button mat-flat-button color="primary"
                      [disabled]="applying()"
                      (click)="onApply()">
                <ng-container>
                  @if (applying()) {
                    <mat-spinner diameter="16"></mat-spinner>
                    <span>Applying…</span>
                  } @else {
                    <mat-icon>build</mat-icon>
                    <span>Apply Auto-Fix</span>
                  }
                </ng-container>
              </button>
            </div>
          } @else {
            <p class="manual-only">
              <mat-icon>info_outline</mat-icon>
              No auto-fix available — follow the manual steps below.
            </p>
          }

          @if (i.warnings.length > 0) {
            <h4>Warnings</h4>
            <ul class="warnings">
              @for (w of i.warnings; track w) {
                <li>{{ w }}</li>
              }
            </ul>
          }

          @if (i.manualSteps.length > 0) {
            <h4>Manual Steps</h4>
            <ol class="manual-steps">
              @for (s of i.manualSteps; track s) {
                <li>{{ s }}</li>
              }
            </ol>
          }
        </section>
      } @else {
        <div class="state-wrap">
          <mat-icon>error_outline</mat-icon>
          <p>Failed to load remediation info.</p>
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .drawer {
      display: flex;
      flex-direction: column;
      min-width: 420px;
      height: 100%;
      color: var(--vy-text-primary);
    }

    header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding: 16px 20px;
      border-bottom: 1px solid var(--vy-border);
      gap: 12px;
    }
    .header-text { flex: 1; min-width: 0; }
    header h2 {
      margin: 0 0 4px;
      font-size: 16px;
      font-weight: 600;
      line-height: 1.3;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    header code {
      font-family: ui-monospace, Menlo, "SF Mono", monospace;
      font-size: 11px;
      color: var(--vy-text-muted);
    }

    section { padding: 12px 20px; }
    section h3 {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--vy-text-muted);
      margin: 0 0 6px;
    }
    section h4 {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--vy-text-muted);
      margin: 14px 0 4px;
    }
    section p {
      margin: 0 0 8px;
      font-size: 13px;
      line-height: 1.5;
    }

    /* Pills */
    .status-bar {
      padding: 0 20px 12px;
      display: flex;
      gap: 8px;
      align-items: center;
      flex-wrap: wrap;
    }
    .pill {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    .sev-critical { background: #fee2e2; color: #991b1b; }
    .sev-high     { background: #ffedd5; color: #9a3412; }
    .sev-medium   { background: #fef3c7; color: #92400e; }
    .sev-low      { background: #dbeafe; color: #1e40af; }
    .st-pass   { background: #dcfce7; color: #166534; }
    .st-fail   { background: #fee2e2; color: #991b1b; }
    .st-warn   { background: #fef3c7; color: #92400e; }
    .st-error  { background: #e5e7eb; color: #374151; }
    .st-skip   { background: #e5e7eb; color: #6b7280; }

    .agent-meta {
      font-size: 12px;
      color: var(--vy-text-muted);
      margin-left: 4px;
    }

    /* Evidence block */
    .evidence {
      font-family: ui-monospace, Menlo, "SF Mono", monospace;
      font-size: 11px;
      background: #0f172a;
      color: #e2e8f0;
      padding: 12px;
      border-radius: 6px;
      white-space: pre-wrap;
      word-break: break-word;
      max-height: 240px;
      overflow: auto;
      margin: 0;
    }

    /* Auto-fix row */
    .auto-fix {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 12px 0;
      flex-wrap: wrap;
    }
    .auto-fix button {
      min-height: 36px;
    }
    .auto-fix button mat-spinner {
      display: inline-block;
      margin-right: 8px;
    }

    .risk {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 600;
    }
    .risk-low    { background: #dcfce7; color: #166534; }
    .risk-medium { background: #fef3c7; color: #92400e; }
    .risk-high   { background: #fee2e2; color: #991b1b; }
    .risk-manual { background: #e5e7eb; color: #374151; }

    .manual-only {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--vy-text-muted);
      font-style: italic;
      font-size: 12px;
    }
    .manual-only mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
    }

    /* Warnings + manual steps */
    .warnings {
      margin: 0;
      padding-left: 20px;
    }
    .warnings li {
      color: #b45309;
      font-size: 12px;
      margin-bottom: 4px;
    }
    .manual-steps {
      margin: 0;
      padding-left: 20px;
    }
    .manual-steps li {
      font-size: 12px;
      margin-bottom: 4px;
      color: var(--vy-text-secondary);
    }

    /* State wrappers */
    .state-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 32px 20px;
      gap: 10px;
      color: var(--vy-text-muted);
      text-align: center;
    }
    .state-wrap mat-icon {
      font-size: 32px;
      width: 32px;
      height: 32px;
      opacity: 0.5;
    }
    .state-wrap p {
      margin: 0;
      font-size: 12px;
    }
  `],
})
export class RemediationDrawerComponent implements OnInit {
  readonly data: RemediationDrawerData = inject(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<MatDialogRef<RemediationDrawerComponent, string | undefined>>(MatDialogRef);
  private readonly agents = inject(AgentsService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly info = signal<RemediationInfo | null>(null);
  readonly applying = signal(false);

  ngOnInit(): void {
    this.agents.getRemediationInfo(this.data.agentId, this.data.check.checkId).subscribe({
      next: (i) => {
        this.info.set(i);
        this.loading.set(false);
      },
      error: () => {
        this.info.set(null);
        this.loading.set(false);
        this.snackBar.open('Failed to load remediation info', 'Dismiss', { duration: 5000 });
      },
    });
  }

  onApply(): void {
    const i = this.info();
    if (!i || !i.autoFixAvailable || !i.actionId) return;

    const confirmData: RemediationConfirmData = {
      agentLabel: this.data.agentLabel ?? this.data.agentId,
      hostname: this.data.hostname ?? '',
      info: i,
    };

    const confirmRef = this.dialog.open<
      RemediationConfirmComponent, RemediationConfirmData, boolean
    >(RemediationConfirmComponent, {
      width: '480px',
      data: confirmData,
      autoFocus: false,
    });

    confirmRef.afterClosed().subscribe(confirmed => {
      if (!confirmed) return;
      this.doApply(i.actionId!);
    });
  }

  private doApply(actionId: string): void {
    this.applying.set(true);
    this.agents.applyRemediation(this.data.agentId, this.data.check.checkId, actionId).subscribe({
      next: () => {
        this.applying.set(false);
        this.snackBar.open(
          'Remediation queued — the agent will report back shortly',
          'OK',
          { duration: 5000 },
        );
        this.dialogRef.close('queued');
      },
      error: (e) => {
        this.applying.set(false);
        const msg = e?.error?.message ?? 'Failed to apply remediation';
        this.snackBar.open(msg, 'Dismiss', { duration: 6000 });
      },
    });
  }

  close(): void {
    this.dialogRef.close();
  }
}
