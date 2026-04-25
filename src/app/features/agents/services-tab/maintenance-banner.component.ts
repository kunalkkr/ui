import { Component, Input, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';

import { AlertSuppressionService } from '../../../core/services/alert-suppression.service';
import { AlertSuppression } from '../../../core/models';

/**
 * Phase 11 Session 5 — banner that sits above the Services table and
 * announces any active suppression windows. Fetches the tenant-active
 * list on init and renders a compact summary; the operator can cancel a
 * window by clicking its "End now" button.
 */
@Component({
  selector: 'vy-maintenance-banner',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule],
  template: `
    @if (suppressions().length > 0) {
      <div class="banner">
        <mat-icon>engineering</mat-icon>
        <div class="banner__body">
          <strong>Active maintenance windows</strong>
          <span class="dim">{{ suppressions().length }} active — alerts suppressed</span>
        </div>
        <ul class="list">
          @for (s of suppressions(); track s.oid) {
            <li>
              <span class="tag">{{ s.scope }}</span>
              <span class="reason">{{ s.reason }}</span>
              @if (s.note) { <span class="dim">— {{ s.note }}</span> }
              <button
                mat-button
                color="warn"
                class="end-btn"
                (click)="cancel(s.oid)">
                End now
              </button>
            </li>
          }
        </ul>
      </div>
    }
  `,
  styles: [`
    :host { display: block; margin-bottom: 16px; }
    .banner {
      display: flex;
      flex-direction: column;
      padding: 12px 16px;
      background: #fffbeb;
      border-left: 4px solid #f59e0b;
      border-radius: 4px;
      gap: 8px;
    }
    .banner__body { display: flex; flex-direction: column; }
    .dim { color: var(--vy-text-muted); font-size: 11px; }
    .list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 4px; }
    .list li {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
    }
    .tag {
      background: #fde68a;
      color: #92400e;
      padding: 1px 6px;
      border-radius: 3px;
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .reason { font-weight: 500; }
    .end-btn { margin-left: auto; }
  `],
})
export class MaintenanceBannerComponent {
  @Input() autoLoad = true;

  private readonly api = inject(AlertSuppressionService);
  private readonly snackBar = inject(MatSnackBar);

  readonly suppressions = signal<AlertSuppression[]>([]);

  ngOnInit(): void {
    if (this.autoLoad) this.refresh();
  }

  refresh(): void {
    this.api.listActive().subscribe({
      next: (rows) => this.suppressions.set(rows ?? []),
      error: () => this.suppressions.set([]),
    });
  }

  cancel(id: string): void {
    if (!confirm('End this maintenance window now?')) return;
    this.api.cancel(id).subscribe({
      next: () => {
        this.snackBar.open('Maintenance window ended', 'OK', { duration: 3000 });
        this.refresh();
      },
      error: (e) =>
        this.snackBar.open(
          e?.error?.message ?? 'Failed to end window',
          'Dismiss',
          { duration: 5000 },
        ),
    });
  }
}
