import { Component, input, computed } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, TooltipItem } from 'chart.js';

/**
 * Severity breakdown doughnut chart (V48 severity columns).
 *
 * Presentational component — parent supplies the 4 failure counts as inputs.
 * Shows an empty grey donut with "No failures" label when all inputs are zero.
 *
 * Colors match the backend PDF (compliance-audit.html) and the doc spec:
 *   critical = red, high = orange, medium = yellow, low = blue
 */
@Component({
  selector: 'vy-severity-breakdown',
  standalone: true,
  imports: [MatCardModule, MatIconModule, BaseChartDirective],
  template: `
    <mat-card class="chart-card">
      <div class="chart-header">
        <div>
          <h3 class="chart-title">Severity Breakdown</h3>
          <p class="chart-subtitle">
            @if (totalFailed() > 0) {
              {{ totalFailed() }} failed {{ totalFailed() === 1 ? 'check' : 'checks' }} across all agents
            } @else {
              All checks passing
            }
          </p>
        </div>
        <div class="chart-legend">
          <span class="legend-item">
            <span class="legend-dot legend-dot--crit"></span> Critical {{ criticalFailed() }}
          </span>
          <span class="legend-item">
            <span class="legend-dot legend-dot--high"></span> High {{ highFailed() }}
          </span>
          <span class="legend-item">
            <span class="legend-dot legend-dot--med"></span> Medium {{ mediumFailed() }}
          </span>
          <span class="legend-item">
            <span class="legend-dot legend-dot--low"></span> Low {{ lowFailed() }}
          </span>
        </div>
      </div>
      <div class="chart-container">
        <canvas baseChart
          [datasets]="chartConfig().datasets"
          [labels]="chartConfig().labels"
          [options]="chartOptions"
          type="doughnut">
        </canvas>
      </div>
    </mat-card>
  `,
  styles: [`
    .chart-card { padding: 20px; background: var(--vy-bg-surface); border: 1px solid var(--vy-border); border-radius: 12px; }
    .chart-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; flex-wrap: wrap; gap: 10px; }
    .chart-title { font-size: 15px; font-weight: 600; color: var(--vy-text-primary); margin: 0; }
    .chart-subtitle { font-size: 11px; color: var(--vy-text-muted); margin: 2px 0 0; }
    .chart-legend { display: flex; gap: 14px; align-items: center; flex-wrap: wrap; }
    .legend-item { display: flex; align-items: center; gap: 5px; font-size: 11px; color: var(--vy-text-secondary); }
    .legend-dot { width: 8px; height: 8px; border-radius: 50%; }
    .legend-dot--crit { background: #ef4444; }
    .legend-dot--high { background: #f97316; }
    .legend-dot--med  { background: #eab308; }
    .legend-dot--low  { background: #3b82f6; }
    .chart-container { position: relative; height: 220px; }
    @media (max-width: 768px) {
      .chart-card { padding: 16px; }
      .chart-title { font-size: 14px; }
      .chart-legend { gap: 10px; }
      .legend-item { font-size: 10px; gap: 4px; }
      .legend-dot { width: 6px; height: 6px; }
      .chart-container { height: 180px; }
    }
    @media (max-width: 480px) {
      .chart-card { padding: 12px; }
      .chart-container { height: 160px; }
    }
  `],
})
export class SeverityBreakdownComponent {
  criticalFailed = input.required<number>();
  highFailed = input.required<number>();
  mediumFailed = input.required<number>();
  lowFailed = input.required<number>();

  /** Derived: total failures across all severities. */
  readonly totalFailed = computed(
    () => this.criticalFailed() + this.highFailed() + this.mediumFailed() + this.lowFailed(),
  );

  chartConfig = computed(() => {
    const empty = this.totalFailed() === 0;
    if (empty) {
      return {
        labels: ['No failures'],
        datasets: [{
          data: [1],
          backgroundColor: ['#e5e7eb'],
          borderWidth: 0,
        }],
      };
    }
    return {
      labels: ['Critical', 'High', 'Medium', 'Low'],
      datasets: [{
        data: [this.criticalFailed(), this.highFailed(), this.mediumFailed(), this.lowFailed()],
        backgroundColor: ['#ef4444', '#f97316', '#eab308', '#3b82f6'],
        borderWidth: 0,
      }],
    };
  });

  chartOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '65%',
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
        displayColors: true,
        callbacks: {
          label: (ctx: TooltipItem<'doughnut'>) => {
            if (this.totalFailed() === 0) return 'No failures';
            const val = ctx.parsed ?? 0;
            const pct = ((val / this.totalFailed()) * 100).toFixed(0);
            return `${ctx.label}: ${val} (${pct}%)`;
          },
        },
      },
    },
  };
}
