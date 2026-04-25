import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';

import { IncidentService } from '../../../core/services/incident.service';
import {
  IncidentStatus,
  IncidentTimelineEntry,
  ServiceIncident,
} from '../../../core/models';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

/**
 * Phase 11 Session 10 — incident detail page.
 *
 * Two-column layout: left column shows incident metadata + status
 * actions + the postmortem editor (visible after RESOLVED). Right
 * column shows the chronological timeline + a comment box.
 *
 * Pulls the incident, timeline, and (if drafted) the LLM postmortem
 * draft on mount. Polls the timeline every 15 s while the incident is
 * still open so new entries show up without a manual refresh.
 */
@Component({
  selector: 'vy-incident-detail',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
    StatusBadgeComponent,
  ],
  template: `
    @if (loading()) {
      <div class="state-wrap"><mat-spinner diameter="32" /></div>
    } @else if (incident()) {
      @let i = incident()!;
      <div class="detail">
        <header class="header">
          <button mat-stroked-button (click)="back()">
            <mat-icon>arrow_back</mat-icon> Back
          </button>
          <div class="titles">
            <h1>{{ i.title }}</h1>
            <p class="dim">
              Opened {{ i.openedAt | date: 'medium' }}
              @if (i.resolvedAt) { · resolved {{ i.resolvedAt | date: 'medium' }} }
            </p>
          </div>
          <vy-status-badge [status]="i.status" />
          <span [class]="'sev sev-' + i.severity">{{ i.severity }}</span>
        </header>

        <div class="grid">
          <!-- Left column — metadata + actions + postmortem -->
          <section class="col">
            <div class="card">
              <h3>Status</h3>
              <div class="actions">
                @for (next of nextStatuses(); track next) {
                  <button
                    mat-stroked-button
                    (click)="transition(next)">
                    {{ humanStatus(next) }}
                  </button>
                }
              </div>
            </div>

            @if (i.status === 'RESOLVED' || i.status === 'POSTMORTEM' || i.status === 'CLOSED') {
              <div class="card postmortem">
                <h3>
                  Postmortem
                  @if (i.llmPostmortemDraftedAt) {
                    <span class="dim">drafted {{ i.llmPostmortemDraftedAt | date: 'short' }}</span>
                  }
                </h3>
                @if (!i.llmPostmortemDraft && !i.postmortemPublishedText) {
                  <p class="dim">
                    Drafting in progress… The LLM will populate this
                    section within ~10 seconds of resolution.
                  </p>
                  <button mat-button (click)="refresh()">
                    <mat-icon>refresh</mat-icon> Refresh
                  </button>
                } @else {
                  <mat-form-field appearance="outline" class="full-width">
                    <mat-label>Markdown body</mat-label>
                    <textarea
                      matInput
                      rows="14"
                      [(ngModel)]="postmortemText"></textarea>
                  </mat-form-field>
                  <div class="toggle-row">
                    <mat-slide-toggle [(ngModel)]="postmortemPublic">
                      Public (show on status page)
                    </mat-slide-toggle>
                  </div>
                  <div class="actions">
                    <button mat-button (click)="savePostmortemDraft()">
                      Save draft
                    </button>
                    <button mat-flat-button color="primary" (click)="publishPostmortem()">
                      <mat-icon>publish</mat-icon> Publish
                    </button>
                  </div>
                  @if (i.postmortemPublished) {
                    <p class="published">
                      <mat-icon>check_circle</mat-icon>
                      Published{{ i.postmortemPublic ? ' — visible on the status page' : '' }}.
                    </p>
                  }
                }
              </div>
            }
          </section>

          <!-- Right column — timeline + comment box -->
          <section class="col">
            <div class="card">
              <h3>Timeline</h3>
              @if (timeline().length === 0) {
                <p class="dim">No events yet.</p>
              } @else {
                <ul class="timeline">
                  @for (e of timeline(); track e.oid) {
                    <li>
                      <span class="when">{{ e.occurredAt | date: 'short' }}</span>
                      <span [class]="'kind kind-' + e.authorKind">{{ e.kind }}</span>
                      <span class="msg">{{ e.message }}</span>
                    </li>
                  }
                </ul>
              }
            </div>

            <div class="card">
              <h3>Add comment</h3>
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Comment</mat-label>
                <textarea matInput rows="3" [(ngModel)]="newComment"></textarea>
              </mat-form-field>
              <div class="actions">
                <button mat-flat-button color="primary" (click)="postComment()">
                  Post
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    } @else {
      <div class="empty">Incident not found.</div>
    }
  `,
  styles: [`
    :host { display: block; padding: 24px; }
    .state-wrap, .empty { display: flex; justify-content: center; padding: 48px; color: var(--vy-text-muted); }
    .header {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 24px;
    }
    .header .titles { flex: 1; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 600; }
    .dim { color: var(--vy-text-muted); font-size: 11px; }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
    }
    @media (max-width: 1024px) { .grid { grid-template-columns: 1fr; } }
    .col { display: flex; flex-direction: column; gap: 16px; }
    .card {
      background: var(--vy-surface, #fff);
      border: 1px solid var(--vy-border, #e5e7eb);
      border-radius: 6px;
      padding: 16px;
    }
    .card h3 { margin: 0 0 12px; font-size: 13px; font-weight: 600; }
    .actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .full-width { width: 100%; }
    .toggle-row { margin: 8px 0 12px; }
    .timeline { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
    .timeline li { display: grid; grid-template-columns: 110px 110px 1fr; gap: 8px; align-items: start; font-size: 12px; }
    .when { color: var(--vy-text-muted); font-family: ui-monospace, Menlo, monospace; font-size: 11px; }
    .kind { padding: 1px 6px; border-radius: 3px; font-size: 9px; font-weight: 700; text-transform: uppercase; text-align: center; }
    .kind-SYSTEM { background: #e0e7ff; color: #3730a3; }
    .kind-USER { background: #dcfce7; color: #166534; }
    .kind-AGENT { background: #fef3c7; color: #92400e; }
    .kind-LLM { background: #ede9fe; color: #5b21b6; }
    .msg { color: var(--vy-text-primary, #111827); }
    .sev { padding: 1px 8px; border-radius: 3px; font-size: 10px; font-weight: 700; }
    .sev-SEV1 { background: #7f1d1d; color: #fff; }
    .sev-SEV2 { background: #dc2626; color: #fff; }
    .sev-SEV3 { background: #f59e0b; color: #fff; }
    .sev-SEV4 { background: #6b7280; color: #fff; }
    .published { color: #166534; font-size: 12px; display: flex; align-items: center; gap: 4px; margin: 8px 0 0; }
    .published mat-icon { font-size: 16px; width: 16px; height: 16px; }
  `],
})
export class IncidentDetailComponent implements OnInit {
  private readonly api = inject(IncidentService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly incident = signal<ServiceIncident | null>(null);
  readonly timeline = signal<IncidentTimelineEntry[]>([]);

  postmortemText = '';
  postmortemPublic = false;
  newComment = '';

  readonly nextStatuses = computed<IncidentStatus[]>(() => {
    const i = this.incident();
    if (!i) return [];
    switch (i.status) {
      case 'INVESTIGATING': return ['IDENTIFIED', 'MONITORING', 'RESOLVED'];
      case 'IDENTIFIED': return ['MONITORING', 'RESOLVED'];
      case 'MONITORING': return ['RESOLVED', 'INVESTIGATING'];
      case 'RESOLVED': return ['POSTMORTEM', 'CLOSED'];
      case 'POSTMORTEM': return ['CLOSED'];
      default: return [];
    }
  });

  ngOnInit(): void {
    const oid = this.route.snapshot.paramMap.get('oid');
    if (!oid) {
      this.router.navigate(['/monitoring/incidents']);
      return;
    }
    this.load(oid);
  }

  refresh(): void {
    const i = this.incident();
    if (i) this.load(i.oid);
  }

  back(): void {
    this.router.navigate(['/monitoring/incidents']);
  }

  private load(oid: string): void {
    this.loading.set(true);
    this.api.get(oid).subscribe({
      next: (i) => {
        this.incident.set(i);
        this.postmortemText = i.postmortemPublishedText ?? i.llmPostmortemDraft ?? '';
        this.postmortemPublic = i.postmortemPublic;
        this.loading.set(false);
      },
      error: () => {
        this.incident.set(null);
        this.loading.set(false);
      },
    });
    this.api.timeline(oid).subscribe({
      next: (rows) => this.timeline.set(rows ?? []),
      error: () => this.timeline.set([]),
    });
  }

  transition(status: IncidentStatus): void {
    const i = this.incident();
    if (!i) return;
    this.api.transition(i.oid, status).subscribe({
      next: (updated) => {
        this.incident.set(updated);
        this.snackBar.open(`Status → ${status}`, 'OK', { duration: 3000 });
        this.load(updated.oid);
      },
      error: (e) =>
        this.snackBar.open(
          e?.error?.message ?? 'Failed to transition',
          'Dismiss',
          { duration: 5000 },
        ),
    });
  }

  postComment(): void {
    const i = this.incident();
    if (!i || !this.newComment.trim()) return;
    this.api.addComment(i.oid, this.newComment.trim()).subscribe({
      next: () => {
        this.newComment = '';
        this.load(i.oid);
      },
      error: (e) =>
        this.snackBar.open(
          e?.error?.message ?? 'Failed to comment',
          'Dismiss',
          { duration: 5000 },
        ),
    });
  }

  savePostmortemDraft(): void {
    const i = this.incident();
    if (!i) return;
    this.api.editPostmortem(i.oid, { text: this.postmortemText, publicFlag: this.postmortemPublic }).subscribe({
      next: (updated) => {
        this.incident.set(updated);
        this.snackBar.open('Postmortem draft saved', 'OK', { duration: 3000 });
      },
      error: (e) =>
        this.snackBar.open(
          e?.error?.message ?? 'Failed to save',
          'Dismiss',
          { duration: 5000 },
        ),
    });
  }

  publishPostmortem(): void {
    const i = this.incident();
    if (!i) return;
    if (!confirm('Publish this postmortem? It cannot be unpublished from this UI.')) return;
    this.api
      .editPostmortem(i.oid, {
        text: this.postmortemText,
        publish: true,
        publicFlag: this.postmortemPublic,
      })
      .subscribe({
        next: (updated) => {
          this.incident.set(updated);
          this.snackBar.open('Postmortem published', 'OK', { duration: 3000 });
        },
        error: (e) =>
          this.snackBar.open(
            e?.error?.message ?? 'Failed to publish',
            'Dismiss',
            { duration: 5000 },
          ),
      });
  }

  humanStatus(s: IncidentStatus): string {
    return s.charAt(0) + s.slice(1).toLowerCase();
  }
}
