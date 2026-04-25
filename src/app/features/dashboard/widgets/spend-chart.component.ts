import { Component, input, OnChanges } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { BillingHistoryRecord } from '../../../core/models';

@Component({
  selector: 'vy-spend-chart',
  standalone: true,
  imports: [MatCardModule, BaseChartDirective],
  templateUrl: './spend-chart.component.html',
  styleUrl: './spend-chart.component.scss',
})
export class SpendChartComponent implements OnChanges {
  data = input<BillingHistoryRecord[]>([]);

  chartData: ChartConfiguration<'line'>['data'] = { labels: [], datasets: [] };

  chartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: 'rgba(51,65,85,0.5)' }, ticks: { color: '#94a3b8' } },
      y: { grid: { color: 'rgba(51,65,85,0.5)' }, ticks: { color: '#94a3b8', callback: (v) => `$${v}` } },
    },
  };

  ngOnChanges(): void {
    const items = this.data();
    const grouped = new Map<string, number>();
    items.forEach(item => {
      const date = item.date.substring(0, 10);
      grouped.set(date, (grouped.get(date) ?? 0) + item.costAmount);
    });
    const sorted = [...grouped.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    this.chartData = {
      labels: sorted.map(([d]) => d),
      datasets: [{
        data: sorted.map(([, v]) => v),
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99,102,241,0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 3,
      }],
    };
  }
}
