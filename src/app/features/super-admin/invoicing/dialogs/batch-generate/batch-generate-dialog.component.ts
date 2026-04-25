import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';

import { InvoicingService } from '../../services/invoicing.service';
import { BatchPreviewRow } from '../../models/invoicing.model';

/**
 * Scope §19.6 — bulk-create draft invoices for every active tenant for a
 * chosen period.
 *
 * Flow: pick period → [Preview] → review rows (tenants with an already-active
 * invoice are shown with an info chip and disabled checkbox) → [Create drafts].
 *
 * Closing the dialog returns {@code true} if drafts were created, so the
 * list page can refresh itself and the stats strip.
 */
@Component({
  selector: 'vy-batch-generate-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule, DecimalPipe,
    MatButtonModule, MatCheckboxModule, MatDialogModule,
    MatFormFieldModule, MatIconModule, MatInputModule, MatProgressSpinnerModule,
    MatSelectModule, MatTableModule, MatTooltipModule,
  ],
  template: `
    <div class="bg">
      <h2 class="bg__title">Batch generate invoices</h2>
      <p class="bg__sub">Select a period, run a preview, then pick the tenants you want to create drafts for. Tenants with an already-active invoice for this period are skipped.</p>

      <div class="bg__controls">
        <mat-form-field appearance="outline" class="bg__period">
          <mat-label>Period</mat-label>
          <mat-select [(ngModel)]="periodYearMonth">
            @for (p of periodOptions(); track p.value) {
              <mat-option [value]="p.value">{{ p.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <button mat-stroked-button color="primary"
                (click)="runPreview()"
                [disabled]="!periodYearMonth || previewing()">
          @if (previewing()) {
            <mat-progress-spinner mode="indeterminate" diameter="16"/>
          } @else {
            <mat-icon>visibility</mat-icon>
          }
          <span>{{ previewing() ? 'Loading…' : 'Preview' }}</span>
        </button>
      </div>

      @if (rows().length > 0) {
        <div class="bg__summary">
          <mat-checkbox [checked]="allSelectableChecked()"
                        [indeterminate]="someSelected() && !allSelectableChecked()"
                        (change)="toggleAll($event.checked)">
            Select all eligible ({{ selectableRows().length }})
          </mat-checkbox>
          <div class="bg__summary-stats">
            <span class="bg__chip">{{ selectedIds().size }} selected</span>
            <span class="bg__chip bg__chip--muted">running total: {{ selectedTotal() | number:'1.2-2' }}</span>
          </div>
        </div>

        <div class="bg__table-wrap">
          <table class="bg__table">
            <thead>
              <tr>
                <th></th>
                <th>Tenant</th>
                <th>Plan</th>
                <th class="num">Cloud</th>
                <th class="num">Discount %</th>
                <th class="num">Subscription</th>
                <th class="num">Estimated total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              @for (r of rows(); track r.tenantId) {
                <tr [class.bg__row--skip]="r.alreadyHasActive">
                  <td>
                    <mat-checkbox
                      [checked]="selectedIds().has(r.tenantId)"
                      [disabled]="r.alreadyHasActive"
                      (change)="toggle(r.tenantId, $event.checked)"/>
                  </td>
                  <td>{{ r.tenantName }}</td>
                  <td><code>{{ r.plan ?? '—' }}</code></td>
                  <td class="num">{{ r.cloudSubtotal | number:'1.2-2' }}</td>
                  <td class="num">{{ r.discountPercent | number:'1.0-2' }}%</td>
                  <td class="num">{{ r.subscriptionFee | number:'1.2-2' }}</td>
                  <td class="num"><b>{{ r.estimatedTotal | number:'1.2-2' }}</b></td>
                  <td>
                    @if (r.alreadyHasActive) {
                      <span class="bg__chip bg__chip--info" matTooltip="An active invoice for this tenant + period already exists">already active</span>
                    } @else {
                      <span class="bg__chip bg__chip--ok">eligible</span>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else if (previewed()) {
        <div class="bg__empty">
          <mat-icon>inbox</mat-icon>
          <p>No tenants returned by the preview.</p>
        </div>
      } @else {
        <div class="bg__hint">Pick a period and click <b>Preview</b> to load tenants and their estimated totals.</div>
      }

      <div class="bg__actions">
        <button mat-button (click)="close()">Cancel</button>
        <button mat-flat-button color="primary"
                (click)="create()"
                [disabled]="selectedIds().size === 0 || creating()">
          @if (creating()) {
            <mat-progress-spinner mode="indeterminate" diameter="18"/>
            Creating…
          } @else {
            Create {{ selectedIds().size > 0 ? selectedIds().size : '' }} draft{{ selectedIds().size === 1 ? '' : 's' }}
          }
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .bg { padding: 20px 22px; min-width: 780px; max-width: 960px; display: flex; flex-direction: column; gap: 14px; }
    .bg__title { margin: 0; font-size: 18px; font-weight: 700; color: var(--vy-text-primary); }
    .bg__sub { margin: 2px 0 10px; font-size: 12.5px; color: var(--vy-text-secondary); line-height: 1.5; max-width: 620px; }

    .bg__controls { display: flex; gap: 12px; align-items: center; }
    .bg__period { min-width: 240px; }

    .bg__summary {
      display: flex; justify-content: space-between; align-items: center; gap: 12px;
      padding: 10px 14px;
      background: var(--vy-bg-elevated); border: 1px solid var(--vy-border); border-radius: 8px;
    }
    .bg__summary-stats { display: flex; gap: 8px; }

    .bg__chip {
      font-size: 11px; padding: 3px 10px; border-radius: 999px;
      background: rgba(99, 102, 241, 0.12); color: #4338ca; font-weight: 600;
    }
    .bg__chip--ok { background: rgba(16, 185, 129, 0.14); color: #065f46; }
    .bg__chip--info { background: rgba(234, 179, 8, 0.14); color: #92400e; }
    .bg__chip--muted { background: var(--vy-bg-surface); color: var(--vy-text-muted); border: 1px solid var(--vy-border); }

    .bg__table-wrap { max-height: 420px; overflow: auto; border: 1px solid var(--vy-border); border-radius: 8px; }
    .bg__table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    .bg__table th, .bg__table td { padding: 8px 10px; border-bottom: 1px solid var(--vy-border); text-align: left; }
    .bg__table th {
      font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 800;
      color: var(--vy-text-muted); background: var(--vy-bg-elevated); position: sticky; top: 0;
    }
    .bg__table .num { text-align: right; font-variant-numeric: tabular-nums; }
    .bg__row--skip { opacity: 0.55; }

    .bg__empty, .bg__hint {
      text-align: center; padding: 32px 16px; color: var(--vy-text-muted);
      border: 1px dashed var(--vy-border); border-radius: 10px; font-size: 13px;
    }
    .bg__empty mat-icon { font-size: 32px; height: 32px; width: 32px; color: var(--vy-text-muted); }

    .bg__actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }

    @media (max-width: 820px) {
      .bg { min-width: auto; width: 100%; }
    }
  `],
})
export class BatchGenerateDialogComponent implements OnInit {
  private readonly api = inject(InvoicingService);
  private readonly dialogRef = inject(MatDialogRef<BatchGenerateDialogComponent>);
  private readonly snack = inject(MatSnackBar);

  periodYearMonth = this.currentPeriodKey(-1); // default: previous month

  rows = signal<BatchPreviewRow[]>([]);
  previewed = signal(false);
  previewing = signal(false);
  creating = signal(false);

  /** Selected tenant ids kept in a signal so template reads update reactively. */
  readonly selectedIds = signal<Set<string>>(new Set());

  readonly selectableRows = computed(() => this.rows().filter(r => !r.alreadyHasActive));
  readonly allSelectableChecked = computed(() => {
    const selectable = this.selectableRows();
    if (selectable.length === 0) return false;
    const s = this.selectedIds();
    return selectable.every(r => s.has(r.tenantId));
  });
  readonly someSelected = computed(() => this.selectedIds().size > 0);
  readonly selectedTotal = computed(() => {
    const ids = this.selectedIds();
    return this.rows()
      .filter(r => ids.has(r.tenantId))
      .reduce((sum, r) => sum + (r.estimatedTotal ?? 0), 0);
  });

  ngOnInit(): void {}

  runPreview(): void {
    this.previewing.set(true);
    this.rows.set([]);
    this.selectedIds.set(new Set());
    this.api.batchPreview(this.periodYearMonth).subscribe({
      next: rows => {
        this.rows.set(rows);
        this.previewed.set(true);
        this.previewing.set(false);
      },
      error: err => {
        this.previewing.set(false);
        this.snack.open(err?.error?.message ?? 'Preview failed', 'Close', { duration: 4000 });
      },
    });
  }

  toggle(tenantId: string, checked: boolean): void {
    const next = new Set(this.selectedIds());
    if (checked) next.add(tenantId); else next.delete(tenantId);
    this.selectedIds.set(next);
  }

  toggleAll(checked: boolean): void {
    if (!checked) {
      this.selectedIds.set(new Set());
      return;
    }
    this.selectedIds.set(new Set(this.selectableRows().map(r => r.tenantId)));
  }

  create(): void {
    const ids = Array.from(this.selectedIds());
    if (ids.length === 0) return;
    this.creating.set(true);
    this.api.batchCreate(this.periodYearMonth, ids).subscribe({
      next: summaries => {
        this.creating.set(false);
        this.snack.open(`Created ${summaries.length} draft${summaries.length === 1 ? '' : 's'}`,
          'OK', { duration: 3000 });
        this.dialogRef.close(true);
      },
      error: err => {
        this.creating.set(false);
        this.snack.open(err?.error?.message ?? 'Create failed', 'Close', { duration: 4000 });
      },
    });
  }

  close(): void { this.dialogRef.close(false); }

  periodOptions(): { value: string; label: string }[] {
    const out: { value: string; label: string }[] = [];
    const now = new Date();
    for (let offset = -6; offset <= 1; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
      const label = d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
      out.push({ value, label });
    }
    return out.reverse();
  }

  private currentPeriodKey(offsetMonths: number): string {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + offsetMonths);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  }
}
