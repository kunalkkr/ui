import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';

import {
  CrashLoopHistoryPoint,
  DockerInsightsService,
  ImageDigestHistoryEntry,
  RecentDeployEntry,
} from '../../../core/services/docker-insights.service';

/**
 * Phase 11 Session 16 — Docker insights panel for the service detail
 * page. Three stacked cards:
 *
 *   1. Crash-loop history — 30-day SVG bar chart (one bar per day)
 *   2. Image digest history — last observed digests with copy buttons
 *   3. Recent deploys — last 5 deploy events linked to incidents
 *
 * Mounted only when the service's {@code type} is {@code "docker"}.
 * Each card collapses with a friendly empty state when there's no data
 * yet (the agent-side DeployDetector is deferred, so the digest +
 * deploys cards are sparse on day one).
 */
@Component({
  selector: 'vy-docker-insights',
  standalone: true,
  imports: [CommonModule, DatePipe, MatIconModule, MatButtonModule],
  template: `
    <section class="insights">
      <h3>Docker insights</h3>

      <!-- Card 1: Crash-loop history -->
      <div class="card">
        <header>
          <mat-icon>history</mat-icon>
          <strong>Crash-loop history</strong>
          <span class="dim">last 30 days</span>
        </header>
        @if (crashLoopMaxCount() === 0) {
          <p class="empty">No crash-loop events in the last 30 days.</p>
        } @else {
          <div class="bar-chart" [attr.data-max]="crashLoopMaxCount()">
            @for (point of crashLoopHistory(); track point.day) {
              <span
                class="bar"
                [class.bar--zero]="point.count === 0"
                [style.height.%]="barHeight(point.count)"
                [title]="point.day + ': ' + point.count + ' crash-loop events'">
              </span>
            }
          </div>
          <p class="dim total">
            {{ crashLoopTotal() }} crash-loop events total
            ({{ crashLoopMaxCount() }} on the worst day)
          </p>
        }
      </div>

      <!-- Card 2: Image digest history -->
      <div class="card">
        <header>
          <mat-icon>fingerprint</mat-icon>
          <strong>Image digest history</strong>
        </header>
        @if (digests().length === 0) {
          <p class="empty">No image digests observed yet.</p>
        } @else {
          <ul class="digest-list">
            @for (d of digests(); track d.digest) {
              <li>
                <code class="digest">{{ shortDigest(d.digest) }}</code>
                <button
                  mat-icon-button
                  (click)="copy(d.digest)"
                  matTooltip="Copy full digest">
                  <mat-icon>content_copy</mat-icon>
                </button>
                <span class="dim">{{ d.image }}</span>
                <span class="when">{{ d.observedAt | date: 'short' }}</span>
                <span class="src">{{ d.source }}</span>
              </li>
            }
          </ul>
        }
      </div>

      <!-- Card 3: Recent deploys -->
      <div class="card">
        <header>
          <mat-icon>rocket_launch</mat-icon>
          <strong>Recent deploys</strong>
        </header>
        @if (deploys().length === 0) {
          <p class="empty">No deploys correlated yet.</p>
        } @else {
          <ul class="deploy-list">
            @for (d of deploys(); track d.observedAt) {
              <li>
                <span class="when">{{ d.observedAt | date: 'short' }}</span>
                <code>{{ shortDigest(d.oldDigest) }}</code>
                <mat-icon>arrow_forward</mat-icon>
                <code>{{ shortDigest(d.newDigest) }}</code>
                @if (d.correlatedIncidentId) {
                  <a [href]="'/monitoring/incidents/' + d.correlatedIncidentId" class="incident-link">
                    correlated incident →
                  </a>
                }
              </li>
            }
          </ul>
        }
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; margin-top: 16px; }
    .insights { display: flex; flex-direction: column; gap: 12px; }
    .insights > h3 {
      margin: 0 0 4px;
      font-size: 13px;
      font-weight: 600;
      color: var(--vy-text-muted);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .card {
      background: var(--vy-surface, #fff);
      border: 1px solid var(--vy-border, #e5e7eb);
      border-radius: 6px;
      padding: 16px;
    }
    .card header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 12px;
    }
    .card header mat-icon { color: var(--vy-text-muted); }
    .card header strong { font-size: 13px; }
    .dim { color: var(--vy-text-muted); font-size: 11px; }
    .empty { text-align: center; padding: 16px; color: var(--vy-text-muted); font-size: 12px; }
    /* Bar chart */
    .bar-chart {
      display: flex;
      align-items: flex-end;
      gap: 3px;
      height: 80px;
    }
    .bar {
      flex: 1;
      background: linear-gradient(to top, #dc2626, #ef4444);
      border-radius: 2px 2px 0 0;
      min-height: 2px;
      transition: opacity 0.15s;
    }
    .bar--zero { background: var(--vy-surface-muted, #f3f4f6); height: 2px !important; }
    .bar:hover { opacity: 0.8; }
    .total { margin: 8px 0 0; }
    /* Digest list */
    .digest-list, .deploy-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .digest-list li {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
    }
    .digest, code {
      background: var(--vy-surface-muted, #f3f4f6);
      padding: 2px 6px;
      border-radius: 3px;
      font-family: ui-monospace, Menlo, monospace;
      font-size: 11px;
    }
    .when { color: var(--vy-text-muted); font-size: 10px; }
    .src {
      background: #e0e7ff;
      color: #3730a3;
      padding: 1px 6px;
      border-radius: 3px;
      font-size: 9px;
      font-weight: 600;
      text-transform: uppercase;
    }
    /* Deploys */
    .deploy-list li {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
    }
    .deploy-list mat-icon {
      font-size: 14px;
      width: 14px;
      height: 14px;
      color: var(--vy-text-muted);
    }
    .incident-link {
      color: var(--vy-primary, #2563eb);
      text-decoration: none;
      margin-left: auto;
    }
    .incident-link:hover { text-decoration: underline; }
  `],
})
export class DockerInsightsComponent implements OnInit {
  readonly serviceOid = input.required<string>();

  private readonly api = inject(DockerInsightsService);
  private readonly snackBar = inject(MatSnackBar);

  readonly crashLoopHistory = signal<CrashLoopHistoryPoint[]>([]);
  readonly digests = signal<ImageDigestHistoryEntry[]>([]);
  readonly deploys = signal<RecentDeployEntry[]>([]);

  readonly crashLoopMaxCount = computed(() =>
    this.crashLoopHistory().reduce((m, p) => Math.max(m, p.count), 0),
  );
  readonly crashLoopTotal = computed(() =>
    this.crashLoopHistory().reduce((sum, p) => sum + p.count, 0),
  );

  ngOnInit(): void {
    this.api.crashLoopHistory(this.serviceOid()).subscribe({
      next: (rows) => this.crashLoopHistory.set(rows ?? []),
      error: () => this.crashLoopHistory.set([]),
    });
    this.api.imageDigestHistory(this.serviceOid()).subscribe({
      next: (rows) => this.digests.set(rows ?? []),
      error: () => this.digests.set([]),
    });
    this.api.recentDeploys(this.serviceOid()).subscribe({
      next: (rows) => this.deploys.set(rows ?? []),
      error: () => this.deploys.set([]),
    });
  }

  barHeight(count: number): number {
    const max = this.crashLoopMaxCount();
    if (max === 0) return 0;
    return Math.max(2, (count / max) * 100);
  }

  shortDigest(d: string): string {
    if (!d) return '';
    if (d.startsWith('sha256:')) {
      return d.substring(7, 19);
    }
    return d.length > 12 ? d.substring(0, 12) : d;
  }

  copy(text: string): void {
    navigator.clipboard.writeText(text).then(
      () => this.snackBar.open('Copied digest', 'OK', { duration: 2000 }),
      () => this.snackBar.open('Copy failed', 'Dismiss', { duration: 3000 }),
    );
  }
}
