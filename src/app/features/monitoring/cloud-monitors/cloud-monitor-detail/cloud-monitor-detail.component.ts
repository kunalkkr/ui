import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { CloudMonitorService } from '../services/cloud-monitor.service';
import {
  AdapterMetadata,
  AdapterMetricDescriptor,
  CloudMonitor,
} from '../models/cloud-monitor.model';

interface MetricTile {
  key: string;
  label: string;
  value: string;
  unit: string;
}

/**
 * Phase 11 S17 — cloud monitor detail view.
 *
 * Mirrors the services-tab detail UX: state pill at the top, metric
 * tiles derived from the adapter's {@code metricSchema} + the last
 * polled event's {@code extra} map, plus the raw config and a
 * Runbook link if configured.
 *
 * v1 does NOT ship the trend chart — the event hypertable query is
 * separate work. The current cached event is all the detail view
 * needs to prove the polling loop is healthy.
 */
@Component({
  selector: 'vy-cloud-monitor-detail',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="detail-page">
      @if (loading()) {
        <div class="state-wrap"><mat-spinner diameter="32" /></div>
      } @else if (monitor()) {
        @let m = monitor()!;
        <header class="header">
          <div>
            <a mat-button routerLink="/monitoring/cloud-monitors">
              <mat-icon>arrow_back</mat-icon>
              All cloud monitors
            </a>
            <h1>{{ m.displayName || m.name }}</h1>
            <p class="subtitle">
              <span class="pill" [class]="'pill-' + m.lastState">{{ m.lastState }}</span>
              <span class="dim">
                · {{ m.provider }} · polled every {{ m.pollIntervalSeconds }}s
              </span>
            </p>
          </div>
          <div class="actions">
            @if (m.runbookUrl) {
              <a mat-stroked-button [href]="m.runbookUrl" target="_blank">
                <mat-icon>menu_book</mat-icon>
                Runbook
              </a>
            }
          </div>
        </header>

        @if (tiles().length > 0) {
          <section class="metrics">
            <h2>Metrics</h2>
            <div class="tile-grid">
              @for (t of tiles(); track t.key) {
                <mat-card class="tile">
                  <div class="tile-label">{{ t.label }}</div>
                  <div class="tile-value">
                    {{ t.value }}<span class="tile-unit">{{ t.unit }}</span>
                  </div>
                </mat-card>
              }
            </div>
          </section>
        }

        <section class="status">
          <h2>Status</h2>
          <dl>
            <dt>Last polled</dt>
            <dd>{{ m.lastPolledAt ? (m.lastPolledAt | date: 'medium') : 'never' }}</dd>
            <dt>State since</dt>
            <dd>{{ m.lastStateSince ? (m.lastStateSince | date: 'medium') : '—' }}</dd>
            <dt>Latency</dt>
            <dd>{{ m.lastLatencyMs ?? '—' }} ms</dd>
            @if (m.lastError) {
              <dt>Last error</dt>
              <dd class="error">{{ m.lastError }}</dd>
            }
          </dl>
        </section>

        <section class="config">
          <h2>Config</h2>
          <pre>{{ m.config | json }}</pre>
        </section>
      } @else {
        <div class="empty">Monitor not found.</div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .detail-page {
        padding: 24px;
      }
      .header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 24px;
      }
      .header h1 {
        margin: 8px 0 0;
        font-size: 24px;
      }
      .subtitle {
        margin: 8px 0 0;
        font-size: 13px;
      }
      .dim {
        color: var(--vy-text-muted);
      }
      .pill {
        padding: 2px 10px;
        border-radius: 10px;
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      .pill-UP { background: #dcfce7; color: #166534; }
      .pill-DEGRADED { background: #fef3c7; color: #92400e; }
      .pill-DOWN { background: #fee2e2; color: #991b1b; }
      .pill-UNKNOWN { background: #f3f4f6; color: #6b7280; }
      .pill-MAINTENANCE { background: #e0e7ff; color: #3730a3; }
      section {
        margin-top: 32px;
      }
      section h2 {
        font-size: 13px;
        text-transform: uppercase;
        color: var(--vy-text-muted);
        letter-spacing: 0.5px;
        margin: 0 0 12px;
      }
      .tile-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
        gap: 16px;
      }
      .tile {
        padding: 16px;
      }
      .tile-label {
        font-size: 12px;
        color: var(--vy-text-muted);
        margin-bottom: 8px;
      }
      .tile-value {
        font-size: 26px;
        font-weight: 600;
      }
      .tile-unit {
        font-size: 12px;
        color: var(--vy-text-muted);
        margin-left: 4px;
      }
      dl {
        display: grid;
        grid-template-columns: 180px 1fr;
        gap: 8px 16px;
        margin: 0;
      }
      dt {
        color: var(--vy-text-muted);
        font-size: 12px;
      }
      dd {
        margin: 0;
        font-size: 13px;
      }
      dd.error {
        color: var(--vy-error);
      }
      pre {
        background: var(--vy-surface-alt, #f9fafb);
        padding: 16px;
        border-radius: 8px;
        font-size: 12px;
        overflow-x: auto;
      }
      .state-wrap,
      .empty {
        display: flex;
        justify-content: center;
        padding: 64px;
        color: var(--vy-text-muted);
      }
    `,
  ],
})
export class CloudMonitorDetailComponent implements OnInit {
  private readonly api = inject(CloudMonitorService);
  private readonly route = inject(ActivatedRoute);

  readonly monitor = signal<CloudMonitor | undefined>(undefined);
  readonly loading = signal(true);
  readonly adapterMeta = signal<AdapterMetadata | undefined>(undefined);

  readonly tiles = computed<MetricTile[]>(() => {
    const m = this.monitor();
    const adapter = this.adapterMeta();
    if (!m || !adapter) return [];
    const schema = adapter.metricSchema || {};
    // The backend's denormalized view doesn't yet expose the last
    // event's extra map — the tiles are sourced from schema keys only.
    // Populating with "—" for the v1 detail view; a follow-up will
    // fetch the latest cloud_monitor_events row and hydrate values.
    return Object.entries(schema).map(([key, desc]) => {
      const descriptor = desc as AdapterMetricDescriptor;
      return {
        key,
        label: descriptor.label,
        value: '—',
        unit: descriptor.unit,
      };
    });
  });

  ngOnInit(): void {
    const oid = this.route.snapshot.paramMap.get('oid');
    if (!oid) {
      this.loading.set(false);
      return;
    }
    this.api.findOne(oid).subscribe({
      next: (m) => {
        this.monitor.set(m);
        this.loading.set(false);
        // Fetch adapter metadata to drive metric tiles labels/units.
        this.api.listAdapters().subscribe((adapters) => {
          this.adapterMeta.set(adapters.find((a) => a.providerSlug === m.provider));
        });
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }
}
