import { Component, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';

@Component({
  selector: 'vy-security-gauge',
  standalone: true,
  imports: [MatCardModule, BaseChartDirective],
  templateUrl: './security-gauge.component.html',
  styleUrl: './security-gauge.component.scss',
})
export class SecurityGaugeComponent {
  score = input(0);
  grade = input('-');
  distribution = input<Record<string, number>>({});

  private readonly severityColors: Record<string, string> = {
    critical: '#ef4444',
    high: '#f97316',
    medium: '#f59e0b',
    low: '#06b6d4',
    info: '#94a3b8',
  };

  get hasDistribution(): boolean {
    return Object.keys(this.distribution()).length > 0;
  }

  get distributionEntries(): { key: string; value: number }[] {
    return Object.entries(this.distribution()).map(([key, value]) => ({ key, value }));
  }

  get totalFindings(): number {
    return Object.values(this.distribution()).reduce((sum, v) => sum + v, 0);
  }

  getSeverityColor(severity: string): string {
    return this.severityColors[severity.toLowerCase()] ?? '#64748b';
  }

  getSeverityPercent(count: number): number {
    const total = this.totalFindings;
    if (!total) return 0;
    return Math.round((count / total) * 100);
  }

  get chartData(): ChartConfiguration<'doughnut'>['data'] {
    const dist = this.distribution();
    const entries = Object.entries(dist);
    if (!entries.length) {
      return {
        labels: ['Score', 'Remaining'],
        datasets: [{
          data: [this.score(), 100 - this.score()],
          backgroundColor: ['#6366f1', '#334155'],
          borderWidth: 0,
        }],
      };
    }
    return {
      labels: entries.map(([severity]) => severity),
      datasets: [{
        data: entries.map(([, count]) => count),
        backgroundColor: entries.map(([severity]) => this.getSeverityColor(severity)),
        borderWidth: 0,
      }],
    };
  }

  chartOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '65%',
    plugins: { legend: { display: false } },
  };
}
