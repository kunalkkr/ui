import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

import { StatusPageService } from '../../../core/services/status-page.service';
import { StatusPage } from '../../../core/models';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { CopyFieldComponent } from '../../../shared/components/copy-field/copy-field.component';

/**
 * Phase 11 Session 11 — tenant-side configuration for the public status page.
 * Enables / disables, edits branding, previews current state, and shows the
 * live URL once published. Template + styles extracted into adjacent files.
 */
@Component({
  selector: 'vy-status-page-config',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatSlideToggleModule, MatProgressSpinnerModule,
    MatTooltipModule, MatDialogModule, MatSnackBarModule,
    PageHeaderComponent, CopyFieldComponent,
  ],
  templateUrl: './status-page-config.component.html',
  styleUrl: './status-page-config.component.scss',
})
export class StatusPageConfigComponent implements OnInit {
  private readonly api = inject(StatusPageService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly page = signal<StatusPage | null>(null);

  form: Partial<StatusPage> = {
    slug: '',
    title: 'System Status',
    subtitle: '',
    logoUrl: '',
    primaryColor: '#22c55e',
    showIncidentHistory: true,
    showUptimeHistoryDays: 90,
    enabled: true,
  };

  /** Live status derived from page() — drives the hero card tone. */
  readonly state = computed<'live' | 'disabled' | 'draft'>(() => {
    const p = this.page();
    if (!p) return 'draft';
    return p.enabled ? 'live' : 'disabled';
  });

  /**
   * Canonical public URL — backend-served at /api/v1/s/{slug}.html
   * (Spring Boot's `server.servlet.context-path: /api/v1` prefixes every endpoint).
   */
  readonly publicUrl = computed(() => {
    const p = this.page();
    if (!p) return '';
    return `${window.location.origin}/api/v1/s/${p.slug}.html`;
  });

  readonly previewSlug = computed(() => this.form.slug || 'your-slug');

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.loading.set(true);
    this.api.get().subscribe({
      next: (p) => {
        this.page.set(p);
        if (p) this.form = { ...p };
        this.loading.set(false);
      },
      error: () => {
        this.page.set(null);
        this.loading.set(false);
      },
    });
  }

  save(form: NgForm): void {
    if (form.invalid) {
      this.snackBar.open('Fix the form errors before saving', 'Close', { duration: 3000 });
      return;
    }
    this.saving.set(true);
    const existing = this.page();
    const req$ = existing ? this.api.update(this.form) : this.api.create(this.form);
    req$.subscribe({
      next: (saved) => {
        this.page.set(saved);
        this.saving.set(false);
        this.snackBar.open(existing ? 'Status page updated' : 'Status page created', 'Close', { duration: 3000 });
      },
      error: (e) => {
        this.saving.set(false);
        this.snackBar.open(e?.error?.message ?? 'Failed to save', 'Close', { duration: 5000 });
      },
    });
  }

  remove(): void {
    const p = this.page();
    if (!p) return;
    this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Remove status page',
        message: `Remove the public status page at /s/${p.slug}? It will stop being reachable immediately. Subscribers will not receive further updates.`,
        confirmLabel: 'Remove',
        warn: true,
      },
    }).afterClosed().subscribe(confirmed => {
      if (!confirmed) return;
      this.api.delete().subscribe({
        next: () => {
          this.page.set(null);
          this.form = { ...this.form, slug: '' };
          this.snackBar.open('Status page removed', 'Close', { duration: 3000 });
        },
        error: (e) => this.snackBar.open(e?.error?.message ?? 'Failed to remove', 'Close', { duration: 5000 }),
      });
    });
  }

  openPublic(): void {
    const p = this.page();
    if (p) window.open(this.publicUrl(), '_blank');
  }

  toggleEnabled(checked: boolean): void {
    this.form.enabled = checked;
    // Only auto-save the enable/disable flip if the page already exists.
    if (this.page()) {
      this.saving.set(true);
      this.api.update({ ...this.form, enabled: checked }).subscribe({
        next: (saved) => {
          this.page.set(saved);
          this.saving.set(false);
          this.snackBar.open(checked ? 'Status page published' : 'Status page disabled', 'Close', { duration: 2500 });
        },
        error: () => {
          this.saving.set(false);
          // revert the toggle in the form if server rejects
          this.form.enabled = !checked;
          this.snackBar.open('Failed to toggle publish state', 'Close', { duration: 4000 });
        },
      });
    }
  }

  /** For the preview panel — keep the contrast readable. */
  isLightColor(hex: string | undefined): boolean {
    if (!hex) return false;
    const c = hex.replace('#', '');
    if (c.length !== 3 && c.length !== 6) return false;
    const f = c.length === 3 ? c.split('').map(x => x + x).join('') : c;
    const r = parseInt(f.slice(0, 2), 16);
    const g = parseInt(f.slice(2, 4), 16);
    const b = parseInt(f.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 140;
  }
}
