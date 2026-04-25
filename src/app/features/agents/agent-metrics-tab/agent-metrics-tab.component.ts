import { Component, inject, input, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { AgentsService } from '../services/agents.service';
import { AgentStore } from '../stores/agent.store';
import { AgentSectionComponent } from '../shared/agent-section/agent-section.component';

@Component({
  selector: 'vy-agent-metrics-tab',
  standalone: true,
  imports: [
    BaseChartDirective,
    MatSelectModule, MatFormFieldModule, MatButtonModule, MatIconModule,
    FormsModule, DecimalPipe,
    AgentSectionComponent,
  ],
  template: `
    <div class="om">
      <!-- KPI strip -->
      @if (store.metricSummary(); as s) {
        <vy-agent-section title="Live metrics" [subtitle]="'Current values · 24h avg/max · ' + s.totalDataPoints + ' data points'">
          <div class="om__kpis">
            <div class="om__kpi" [class]="'om__kpi--' + cpuTone(s.currentCpu)">
              <div class="om__kpi-head">
                <span class="om__kpi-label">CPU</span>
                <span class="om__kpi-dot"></span>
              </div>
              <div class="om__kpi-value">{{ s.currentCpu | number:'1.0-0' }}<small>%</small></div>
              <div class="om__kpi-foot">avg {{ s.avgCpu24h | number:'1.0-0' }}% · max {{ s.maxCpu24h | number:'1.0-0' }}%</div>
              <div class="om__kpi-bar"><div [style.width.%]="clamp(s.currentCpu)"></div></div>
            </div>

            <div class="om__kpi" [class]="'om__kpi--' + cpuTone(s.currentRam)">
              <div class="om__kpi-head">
                <span class="om__kpi-label">Memory</span>
                <span class="om__kpi-dot"></span>
              </div>
              <div class="om__kpi-value">{{ s.currentRam | number:'1.0-0' }}<small>%</small></div>
              <div class="om__kpi-foot">avg {{ s.avgRam24h | number:'1.0-0' }}% · max {{ s.maxRam24h | number:'1.0-0' }}%</div>
              <div class="om__kpi-bar"><div [style.width.%]="clamp(s.currentRam)"></div></div>
            </div>

            <div class="om__kpi" [class]="'om__kpi--' + latencyTone(s.currentLatency)">
              <div class="om__kpi-head">
                <span class="om__kpi-label">Latency</span>
                <span class="om__kpi-dot"></span>
              </div>
              <div class="om__kpi-value">{{ s.currentLatency | number:'1.0-0' }}<small>ms</small></div>
              <div class="om__kpi-foot">round-trip to agent</div>
            </div>

            <div class="om__kpi">
              <div class="om__kpi-head">
                <span class="om__kpi-label">Data points</span>
              </div>
              <div class="om__kpi-value">{{ s.totalDataPoints }}</div>
              <div class="om__kpi-foot">over 24 hours</div>
            </div>
          </div>
        </vy-agent-section>
      }

      <!-- Chart -->
      <vy-agent-section title="Resource utilization" subtitle="CPU · memory · latency over the selected window">
        <div actions class="om__range">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="om__range-field">
            <mat-select [(ngModel)]="selectedHours" (selectionChange)="loadChart()">
              <mat-option [value]="1">Last 1 hour</mat-option>
              <mat-option [value]="6">Last 6 hours</mat-option>
              <mat-option [value]="24">Last 24 hours</mat-option>
              <mat-option [value]="168">Last 7 days</mat-option>
              <mat-option [value]="720">Last 30 days</mat-option>
            </mat-select>
          </mat-form-field>
          <button mat-stroked-button (click)="loadChart()" aria-label="Refresh">
            <mat-icon>refresh</mat-icon>
          </button>
        </div>

        @if (chartData()) {
          <div class="om__chart">
            <canvas baseChart [data]="chartData()!" [options]="chartOptions" type="line"></canvas>
          </div>
        } @else {
          <div class="om__chart-empty">
            <mat-icon>show_chart</mat-icon>
            <p>No data in the selected window yet.</p>
          </div>
        }
      </vy-agent-section>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .om {
      padding: 20px;
      display: flex; flex-direction: column; gap: 20px;
    }

    /* ── KPI STRIP ── */
    .om__kpis {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 12px;
    }
    .om__kpi {
      background: var(--vy-bg-elevated);
      border: 1px solid var(--vy-border);
      border-radius: 10px;
      padding: 14px 16px;
      display: flex; flex-direction: column; gap: 6px;
      position: relative; overflow: hidden;
    }
    .om__kpi::before {
      content: ''; position: absolute; left: 0; top: 0; bottom: 0;
      width: 3px; background: var(--vy-border);
    }
    .om__kpi--ok::before { background: var(--vy-success); }
    .om__kpi--warn::before { background: var(--vy-warning); }
    .om__kpi--danger::before { background: var(--vy-error); }

    .om__kpi-head {
      display: flex; justify-content: space-between; align-items: center;
      font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em;
      color: var(--vy-text-muted); font-weight: 700;
    }
    .om__kpi-dot {
      width: 8px; height: 8px; border-radius: 50%;
      background: var(--vy-text-muted);
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--vy-text-muted) 20%, transparent);
    }
    .om__kpi--ok .om__kpi-dot { background: var(--vy-success); box-shadow: 0 0 0 3px rgba(34,197,94,0.2); }
    .om__kpi--warn .om__kpi-dot { background: var(--vy-warning); box-shadow: 0 0 0 3px rgba(245,158,11,0.2); }
    .om__kpi--danger .om__kpi-dot { background: var(--vy-error); box-shadow: 0 0 0 3px rgba(239,68,68,0.2); }

    .om__kpi-value {
      font-size: 28px; font-weight: 800; color: var(--vy-text-primary); line-height: 1;
      display: flex; align-items: baseline;
    }
    .om__kpi-value small {
      font-size: 13px; font-weight: 600; color: var(--vy-text-secondary);
      margin-left: 3px;
    }
    .om__kpi-foot {
      font-size: 11px; color: var(--vy-text-muted);
    }
    .om__kpi-bar {
      height: 4px; border-radius: 2px; background: var(--vy-border); overflow: hidden; margin-top: 4px;
    }
    .om__kpi-bar > div {
      height: 100%; background: var(--vy-text-muted);
      transition: width 0.3s ease;
    }
    .om__kpi--ok .om__kpi-bar > div { background: var(--vy-success); }
    .om__kpi--warn .om__kpi-bar > div { background: var(--vy-warning); }
    .om__kpi--danger .om__kpi-bar > div { background: var(--vy-error); }

    /* ── CHART ── */
    .om__range { display: flex; gap: 6px; align-items: center; }
    .om__range-field { width: 170px; }
    .om__range-field ::ng-deep .mat-mdc-form-field-subscript-wrapper { display: none; }
    .om__range-field ::ng-deep .mat-mdc-text-field-wrapper { height: 40px; }
    .om__range-field ::ng-deep .mat-mdc-form-field-infix { padding-top: 8px; padding-bottom: 8px; min-height: 24px; }

    .om__chart {
      height: 360px; position: relative;
      padding: 10px 0;
    }
    .om__chart-empty {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 8px; padding: 48px 16px;
      color: var(--vy-text-muted);
    }
    .om__chart-empty mat-icon {
      font-size: 42px; width: 42px; height: 42px; opacity: 0.4;
    }
    .om__chart-empty p { margin: 0; font-size: 13px; }
  `],
})
export class AgentMetricsTabComponent implements OnInit {
  agentId = input.required<string>();
  readonly store = inject(AgentStore);
  private readonly agentsService = inject(AgentsService);

  selectedHours = 24;
  chartData = signal<ChartConfiguration<'line'>['data'] | null>(null);

  chartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    scales: {
      x: { title: { display: true, text: 'Time' }, ticks: { maxTicksLimit: 20 } },
      y: { title: { display: true, text: '%' }, min: 0, max: 100, position: 'left' },
      y1: { title: { display: true, text: 'ms' }, position: 'right', grid: { drawOnChartArea: false } },
    },
    plugins: { legend: { position: 'top' } },
  };

  ngOnInit(): void {
    this.loadChart();
  }

  loadChart(): void {
    this.agentsService.getDashboardMetrics(this.agentId(), this.selectedHours).subscribe(data => {
      const reversed = [...data].reverse();
      const labels = reversed.map(d => new Date(d.bucket).toLocaleString());
      this.chartData.set({
        labels,
        datasets: [
          {
            label: 'CPU %', data: reversed.map(d => d.avgCpu),
            borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,0.1)',
            fill: true, tension: 0.3, pointRadius: 0,
          },
          {
            label: 'RAM %', data: reversed.map(d => d.avgRam),
            borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,0.1)',
            fill: true, tension: 0.3, pointRadius: 0,
          },
          {
            label: 'Latency ms', data: reversed.map(d => d.avgLatency),
            borderColor: '#f59e0b', tension: 0.3, pointRadius: 0, yAxisID: 'y1',
          },
        ],
      });
    });
  }

  clamp(v: number): number {
    if (v == null || isNaN(v)) return 0;
    return Math.max(0, Math.min(100, v));
  }

  cpuTone(v: number): 'ok' | 'warn' | 'danger' {
    if (v == null) return 'ok';
    if (v >= 85) return 'danger';
    if (v >= 70) return 'warn';
    return 'ok';
  }

  latencyTone(v: number): 'ok' | 'warn' | 'danger' {
    if (v == null) return 'ok';
    if (v >= 300) return 'danger';
    if (v >= 120) return 'warn';
    return 'ok';
  }
}
