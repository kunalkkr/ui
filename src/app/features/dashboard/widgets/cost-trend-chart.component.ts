import { Component, input, computed } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, TooltipItem } from 'chart.js';
import { DailyCostTrend, CostAnomaly } from '../../../core/models';

@Component({
  selector: 'vy-cost-trend-chart',
  standalone: true,
  imports: [MatCardModule, MatIconModule, BaseChartDirective],
  template: `
    <mat-card class="chart-card">
      <div class="chart-header">
        <div>
          <h3 class="chart-title">Daily Cost Trend</h3>
          <p class="chart-subtitle">Current vs previous month comparison</p>
        </div>
        <div class="chart-legend">
          <span class="legend-item">
            <span class="legend-dot legend-dot--current"></span> Current Month
          </span>
          <span class="legend-item">
            <span class="legend-dot legend-dot--previous"></span> Previous Month
          </span>
          @if (anomalies().length > 0) {
            <span class="legend-item">
              <span class="legend-dot legend-dot--anomaly"></span> Anomalies
            </span>
          }
        </div>
      </div>
      <div class="chart-container">
        <canvas baseChart
          [datasets]="chartConfig().datasets"
          [labels]="chartConfig().labels"
          [options]="chartOptions"
          type="line">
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
    .legend-dot--current { background: #6366f1; }
    .legend-dot--previous { background: #475569; }
    .legend-dot--anomaly { background: #ef4444; }
    .chart-container { position: relative; height: 280px; }
    @media (max-width: 768px) {
      .chart-card { padding: 16px; }
      .chart-header { margin-bottom: 10px; gap: 8px; }
      .chart-title { font-size: 14px; }
      .chart-legend { gap: 10px; }
      .legend-item { font-size: 10px; gap: 4px; }
      .legend-dot { width: 6px; height: 6px; }
      .chart-container { height: 200px; }
    }
    @media (max-width: 480px) {
      .chart-card { padding: 12px; }
      .chart-container { height: 170px; }
    }
  `],
})
export class CostTrendChartComponent {
  trend = input<DailyCostTrend | null>(null);
  anomalies = input<CostAnomaly[]>([]);

  chartConfig = computed(() => {
    const t = this.trend();
    if (!t) return { labels: [] as string[], datasets: [] as any[] };

    const curData = t.currentMonth ?? [];
    const prevData = t.previousMonth ?? [];

    const maxDays = Math.max(curData.length, prevData.length);
    const labels = Array.from({ length: maxDays }, (_, i) => `Day ${i + 1}`);

    const anomalyDates = new Set(this.anomalies().map(a => a.date));
    const anomalyPoints = curData.map(d => anomalyDates.has(d.date) ? d.cost : null);

    const datasets: any[] = [
      {
        label: 'Current Month',
        data: curData.map(d => d.cost),
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.08)',
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: '#6366f1',
        pointBorderColor: '#6366f1',
        pointHoverRadius: 6,
        borderWidth: 2.5,
        order: 1,
      },
      {
        label: 'Previous Month',
        data: prevData.map(d => d.cost),
        borderColor: '#475569',
        backgroundColor: 'transparent',
        borderDash: [6, 4],
        fill: false,
        tension: 0.4,
        pointRadius: 2,
        pointBackgroundColor: '#475569',
        pointBorderColor: '#475569',
        pointHoverRadius: 5,
        borderWidth: 1.5,
        order: 2,
      },
    ];

    if (anomalyPoints.some(p => p !== null)) {
      datasets.push({
        label: 'Anomalies',
        data: anomalyPoints,
        borderColor: 'transparent',
        backgroundColor: 'transparent',
        pointRadius: anomalyPoints.map(p => p !== null ? 8 : 0),
        pointBackgroundColor: anomalyPoints.map((p, i) => {
          if (p === null) return 'transparent';
          const anomaly = this.anomalies().find(a => a.date === curData[i]?.date);
          return anomaly?.flag === 'SPIKE' ? '#ef4444' : '#10b981';
        }),
        pointBorderColor: anomalyPoints.map((p, i) => {
          if (p === null) return 'transparent';
          const anomaly = this.anomalies().find(a => a.date === curData[i]?.date);
          return anomaly?.flag === 'SPIKE' ? '#ef4444' : '#10b981';
        }),
        pointBorderWidth: 2,
        pointHoverRadius: 10,
        showLine: false,
        order: 0,
      });
    }

    return { labels, datasets };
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
        displayColors: true,
        callbacks: {
          label: (ctx: TooltipItem<'line'>) => {
            const val = ctx.parsed.y ?? 0;
            if (ctx.dataset.label === 'Anomalies') {
              return `Anomaly: $${val.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
            }
            return `${ctx.dataset.label ?? ''}: $${val.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { color: 'rgba(51, 65, 85, 0.3)' },
        ticks: { color: '#64748b', font: { size: 11 }, maxTicksLimit: 15 },
      },
      y: {
        grid: { color: 'rgba(51, 65, 85, 0.3)' },
        ticks: {
          color: '#64748b',
          font: { size: 11 },
          callback: (v) => `$${Number(v).toLocaleString()}`,
        },
        beginAtZero: true,
      },
    },
  };
}