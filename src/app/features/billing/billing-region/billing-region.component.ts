import { Component, effect, inject, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';
import { BillingService } from '../services/billing.service';
import { RegionCost } from '../../../core/models';

export interface RegionCostWithPercentage extends RegionCost {
  percentage: number;
}

@Component({
  selector: 'vy-billing-region',
  standalone: true,
  imports: [DecimalPipe, MatCardModule, BaseChartDirective, CurrencyFormatPipe],
  templateUrl: './billing-region.component.html',
  styleUrl: './billing-region.component.scss',
})
export class BillingRegionComponent {
  private readonly billingService = inject(BillingService);

  start = input.required<string>();
  end = input.required<string>();

  regions = signal<RegionCostWithPercentage[]>([]);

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

  private readonly colors = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#a855f7'];

  constructor() {
    effect(() => {
      const s = this.start();
      const e = this.end();
      this.loadData(s, e);
    });
  }

  private loadData(start: string, end: string): void {
    this.billingService.getRegionBreakdown(start, end).subscribe(data => {
      const total = data.reduce((sum, d) => sum + d.totalCost, 0);
      const withPct: RegionCostWithPercentage[] = data.map(d => ({
        ...d,
        region: d.region || 'Global / Unknown',
        percentage: total > 0 ? (d.totalCost / total) * 100 : 0,
      }));
      this.regions.set(withPct);

      const labels = withPct.map(d => d.region);
      const values = withPct.map(d => d.totalCost);

      this.barData = {
        labels,
        datasets: [{ data: values, backgroundColor: this.colors.slice(0, labels.length) }],
      };
      this.pieData = {
        labels,
        datasets: [{ data: values, backgroundColor: this.colors.slice(0, labels.length), borderWidth: 0 }],
      };
    });
  }
}
