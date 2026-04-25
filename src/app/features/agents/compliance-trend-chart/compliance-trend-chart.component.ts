import { Component, input, computed } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, TooltipItem } from 'chart.js';
import { ComplianceTrendPoint } from '../../../core/models';

/**
 * Compliance trend line chart — shows score % over time for one
 * (agent, framework) pair. Presentational: parent fetches the data via
 * {@link AgentsService#getComplianceTrend} and passes it as an input.
 *
 * Designed to match the house style used by cost-trend-chart:
 *   - mat-card wrapper with `--vy-*` CSS variables
 *   - 4-column legend, inline tooltip styling
 *   - ng2-charts `BaseChartDirective` with canvas `type="line"`
 */
@Component({
  selector: 'vy-compliance-trend-chart',
  standalone: true,
  imports: [MatCardModule, MatIconModule, BaseChartDirective, DecimalPipe],
  template: `
    <mat-card class="chart-card">
      <div class="chart-header">
        <div>
          <h3 class="chart-title">Compliance Trend</h3>
          <p class="chart-subtitle">
            @if (points().length > 0) {
              {{ framework() }} · Last {{ points().length }} {{ points().length === 1 ? 'scan' : 'scans' }}
            } @else {
              {{ framework() }} · No scans in the last {{ days() }} days
            }
          </p>
        </div>
        @if (points().length > 0) {
          <div class="chart-summary">
            <span class="summary-item">
              <span class="summary-label">Latest</span>
              <span class="summary-value" [style.color]="latestColor()">
                {{ latestScore() | number:'1.1-1' }}%
              </span>
            </span>
            <span class="summary-item">
              <span class="summary-label">Grade</span>
              <span class="summary-value" [style.color]="latestColor()">{{ latestGrade() }}</span>
            </span>
          </div>
        }
      </div>
      <div class="chart-container">
        @if (points().length > 0) {
          <canvas baseChart
            [datasets]="chartConfig().datasets"
            [labels]="chartConfig().labels"
            [options]="chartOptions"
            type="line">
          </canvas>
        } @else {
          <div class="empty">
            <mat-icon>timeline</mat-icon>
            <p>No scan history yet. The chart will appear after the first scan for this framework.</p>
          </div>
        }
      </div>
    </mat-card>
  `,
  styles: [`
    .chart-card { padding: 20px; background: var(--vy-bg-surface); border: 1px solid var(--vy-border); border-radius: 12px; }
    .chart-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; flex-wrap: wrap; gap: 10px; }
    .chart-title { font-size: 15px; font-weight: 600; color: var(--vy-text-primary); margin: 0; }
    .chart-subtitle { font-size: 11px; color: var(--vy-text-muted); margin: 2px 0 0; }
    .chart-summary { display: flex; gap: 16px; align-items: center; }
    .summary-item { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
    .summary-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: var(--vy-text-muted); }
    .summary-value { font-size: 16px; font-weight: 700; }
    .chart-container { position: relative; height: 240px; }
    .empty { display: flex; flex-direction: column; align-items: center; justify-content: center;
             height: 100%; color: var(--vy-text-muted); gap: 8px; text-align: center; padding: 16px; }
    .empty mat-icon { font-size: 32px; width: 32px; height: 32px; opacity: 0.4; }
    .empty p { margin: 0; font-size: 12px; max-width: 240px; }
    @media (max-width: 768px) {
      .chart-card { padding: 16px; }
      .chart-title { font-size: 14px; }
      .chart-container { height: 200px; }
      .summary-value { font-size: 14px; }
    }
    @media (max-width: 480px) {
      .chart-card { padding: 12px; }
      .chart-container { height: 170px; }
    }
  `],
})
export class ComplianceTrendChartComponent {
  /** Trend data points — ascending by scannedAt. */
  points = input.required<ComplianceTrendPoint[]>();
  framework = input.required<string>();
  days = input<number>(30);

  readonly latestScore = computed(() => {
    const p = this.points();
    return p.length > 0 ? p[p.length - 1].scorePercent : 0;
  });

  readonly latestGrade = computed(() => {
    const p = this.points();
    return p.length > 0 ? p[p.length - 1].grade : '—';
  });

  /** Latest-score color (green ≥90, olive ≥80, amber ≥70, orange ≥60, red <60). */
  readonly latestColor = computed(() => {
    const s = this.latestScore();
    if (s >= 90) return '#16a34a';
    if (s >= 80) return '#65a30d';
    if (s >= 70) return '#ca8a04';
    if (s >= 60) return '#ea580c';
    return '#dc2626';
  });

  chartConfig = computed(() => {
    const p = this.points();
    return {
      labels: p.map(pt => new Date(pt.scannedAt).toLocaleDateString()),
      datasets: [{
        label: 'Compliance %',
        data: p.map(pt => pt.scorePercent),
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.08)',
        fill: true,
        tension: 0.3,
        pointRadius: 3,
        pointBackgroundColor: '#6366f1',
        pointBorderColor: '#6366f1',
        pointHoverRadius: 6,
        borderWidth: 2.5,
      }],
    };
  });

  chartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#1e293b',
        titleColor: '#f1f5f9',
        bodyColor: '#94a3b8',
        borderColor: '#334155',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 8,
        displayColors: false,
        callbacks: {
          label: (ctx: TooltipItem<'line'>) => {
            const val = Number(ctx.parsed.y ?? 0);
            const point = this.points()[ctx.dataIndex];
            return point
              ? `${val.toFixed(1)}% (Grade ${point.grade})`
              : `${val.toFixed(1)}%`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { color: 'rgba(51, 65, 85, 0.3)' },
        ticks: { color: '#64748b', font: { size: 11 }, maxTicksLimit: 12 },
      },
      y: {
        grid: { color: 'rgba(51, 65, 85, 0.3)' },
        ticks: {
          color: '#64748b',
          font: { size: 11 },
          callback: (v) => `${v}%`,
        },
        min: 0,
        max: 100,
      },
    },
  };
}
