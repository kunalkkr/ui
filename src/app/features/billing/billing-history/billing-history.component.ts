import { Component, effect, inject, input, signal } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';
import { BillingService } from '../services/billing.service';
import { BillingHistoryRecord } from '../../../core/models';

@Component({
  selector: 'vy-billing-history',
  standalone: true,
  imports: [MatTableModule, MatCardModule, MatIconModule, MatPaginatorModule, BaseChartDirective, CurrencyFormatPipe],
  templateUrl: './billing-history.component.html',
  styleUrl: './billing-history.component.scss',
})
export class BillingHistoryComponent {
  private readonly billingService = inject(BillingService);

  /** Date range inputs from parent */
  start = input.required<string>();
  end = input.required<string>();

  displayedColumns = ['date', 'serviceName', 'costAmount', 'currency'];
  records = signal<BillingHistoryRecord[]>([]);
  totalElements = signal(0);
  page = 0;
  size = 20;

  chartData: ChartConfiguration<'line'>['data'] = { labels: [], datasets: [] };
  chartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: 'rgba(51,65,85,0.5)' }, ticks: { color: '#94a3b8' } },
      y: { grid: { color: 'rgba(51,65,85,0.5)' }, ticks: { color: '#94a3b8', callback: v => `$${v}` } },
    },
  };

  constructor() {
    effect(() => {
      const s = this.start();
      const e = this.end();
      this.page = 0;
      this.loadData(s, e);
    });
  }

  private loadData(start: string, end: string): void {
    this.billingService.getHistory(start, end, this.page, this.size).subscribe(res => {
      this.records.set(res.content);
      this.totalElements.set(res.totalElements);
      this.updateChart(res.content);
    });
  }

  onPageChange(event: PageEvent): void {
    this.page = event.pageIndex;
    this.size = event.pageSize;
    this.loadData(this.start(), this.end());
  }

  private updateChart(items: BillingHistoryRecord[]): void {
    const grouped = new Map<string, number>();
    items.forEach(item => {
      const date = item.date.substring(0, 10);
      grouped.set(date, (grouped.get(date) ?? 0) + item.costAmount);
    });
    const sorted = [...grouped.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    this.chartData = {
      labels: sorted.map(([d]) => d),
      datasets: [{ data: sorted.map(([, v]) => v), borderColor: '#6366f1', backgroundColor: 'rgba(99,102,241,0.1)', fill: true, tension: 0.4 }],
    };
  }
}
