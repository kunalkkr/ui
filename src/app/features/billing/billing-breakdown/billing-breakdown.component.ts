import { Component, effect, inject, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';
import { BillingService } from '../services/billing.service';
import { BillingBreakdown } from '../../../core/models';

export interface BreakdownWithPercentage extends BillingBreakdown {
  percentage: number;
}

@Component({
  selector: 'vy-billing-breakdown',
  standalone: true,
  imports: [DecimalPipe, MatCardModule, BaseChartDirective, CurrencyFormatPipe],
  templateUrl: './billing-breakdown.component.html',
  styleUrl: './billing-breakdown.component.scss',
})
export class BillingBreakdownComponent {
  private readonly billingService = inject(BillingService);

  /** Date range inputs from parent */
  start = input.required<string>();
  end = input.required<string>();

  breakdown = signal<BreakdownWithPercentage[]>([]);

  barData: ChartConfiguration<'bar'>['data'] = { labels: [], datasets: [] };
  pieData: ChartConfiguration<'doughnut'>['data'] = { labels: [], datasets: [] };

  barOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true, indexAxis: 'y',
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: 'rgba(51,65,85,0.5)' }, ticks: { color: '#94a3b8', callback: v => `$${v}` } },
      y: { grid: { display: false }, ticks: { color: '#94a3b8' } },
    },
  };

  pieOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true, cutout: '60%',
    plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', font: { size: 11 } } } },
  };

  private readonly colors = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  constructor() {
    effect(() => {
      const s = this.start();
      const e = this.end();
      this.loadData(s, e);
    });
  }

  private loadData(start: string, end: string): void {
    this.billingService.getBreakdown(start, end).subscribe(data => {
      const total = data.reduce((sum, d) => sum + d.totalCost, 0);
      const withPct: BreakdownWithPercentage[] = data.map(d => ({
        ...d,
        percentage: total > 0 ? (d.totalCost / total) * 100 : 0,
      }));
      this.breakdown.set(withPct);

      this.barData = {
        labels: data.map(d => d.serviceName),
        datasets: [{ data: data.map(d => d.totalCost), backgroundColor: this.colors.slice(0, data.length) }],
      };
      this.pieData = {
        labels: data.map(d => d.serviceName),
        datasets: [{ data: data.map(d => d.totalCost), backgroundColor: this.colors.slice(0, data.length), borderWidth: 0 }],
      };
    });
  }
}
