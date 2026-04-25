import { Component, input, computed } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { DecimalPipe } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { ServiceCostEntry } from '../../../core/models';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';

@Component({
  selector: 'vy-top-services-chart',
  standalone: true,
  imports: [MatCardModule, MatIconModule, BaseChartDirective, CurrencyFormatPipe, DecimalPipe],
  template: `
    <mat-card class="chart-card">
      <h3 class="chart-title">Top Services by Cost</h3>
      @if (services().length === 0) {
        <p class="no-data">No service data available</p>
      } @else {
        <div class="chart-container">
          <canvas baseChart
            [datasets]="chartConfig().datasets"
            [labels]="chartConfig().labels"
            [options]="chartOptions"
            type="bar">
          </canvas>
        </div>
        <div class="services-table">
          @for (svc of services(); track svc.serviceName; let i = $index) {
            <div class="service-row">
              <div class="service-row__rank">{{ i + 1 }}</div>
              <div class="service-row__info">
                <span class="service-name">{{ svc.serviceName }}</span>
                <span class="service-pct">{{ svc.percentage | number:'1.1-1' }}% of total</span>
              </div>
              <div class="service-row__cost">
                <span class="cost-current">{{ svc.currentMonthCost | currencyFormat }}</span>
                <span class="cost-change" [class.up]="svc.changePercent > 0" [class.down]="svc.changePercent < 0">
                  <mat-icon>{{ svc.changePercent > 0 ? 'arrow_upward' : svc.changePercent < 0 ? 'arrow_downward' : 'remove' }}</mat-icon>
                  {{ svc.changePercent > 0 ? '+' : '' }}{{ svc.changePercent | number:'1.1-1' }}%
                </span>
              </div>
            </div>
          }
        </div>
      }
    </mat-card>
  `,
  styles: [`
    .chart-card { padding: 20px; background: var(--vy-bg-surface); border: 1px solid var(--vy-border); border-radius: 12px; }
    .chart-title { font-size: 15px; font-weight: 600; color: var(--vy-text-primary); margin: 0 0 14px; }
    .no-data { color: var(--vy-text-muted); text-align: center; padding: 24px 0; font-size: 13px; }
    .chart-container { position: relative; height: 200px; margin-bottom: 14px; }
    .services-table { display: flex; flex-direction: column; }
    .service-row {
      display: flex; align-items: center; gap: 10px; padding: 8px 0;
      border-bottom: 1px solid rgba(51, 65, 85, 0.3);
      &:last-child { border-bottom: none; }
    }
    .service-row__rank {
      width: 22px; height: 22px; border-radius: 5px; display: flex; align-items: center; justify-content: center;
      font-size: 10px; font-weight: 700; color: var(--vy-text-muted); background: var(--vy-bg-elevated); flex-shrink: 0;
    }
    .service-row__info { flex: 1; min-width: 0; }
    .service-name { display: block; font-size: 12px; font-weight: 500; color: var(--vy-text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .service-pct { font-size: 10px; color: var(--vy-text-muted); }
    .service-row__cost { text-align: right; flex-shrink: 0; }
    .cost-current { display: block; font-size: 13px; font-weight: 700; color: var(--vy-text-primary); }
    .cost-change {
      display: inline-flex; align-items: center; gap: 2px; font-size: 10px; font-weight: 600;
      mat-icon { font-size: 11px; width: 11px; height: 11px; }
      &.up { color: var(--vy-error); }
      &.down { color: var(--vy-success); }
    }
    @media (max-width: 768px) {
      .chart-card { padding: 16px; }
      .chart-title { font-size: 14px; margin: 0 0 10px; }
      .chart-container { height: 160px; margin-bottom: 10px; }
      .service-row { gap: 8px; padding: 6px 0; }
      .service-row__rank { width: 20px; height: 20px; font-size: 9px; }
      .service-name { font-size: 11px; }
      .cost-current { font-size: 12px; }
    }
    @media (max-width: 480px) {
      .chart-card { padding: 12px; }
      .chart-container { height: 140px; margin-bottom: 8px; }
      .service-row__rank { display: none; }
    }
  `],
})
export class TopServicesChartComponent {
  services = input<ServiceCostEntry[]>([]);

  private readonly barColors = [
    '#6366f1', '#8b5cf6', '#a78bfa', '#06b6d4', '#14b8a6',
    '#10b981', '#f59e0b', '#f97316', '#ef4444', '#ec4899',
  ];

  chartConfig = computed(() => {
    const data = this.services();
    return {
      labels: data.map(s => s.serviceName),
      datasets: [
        {
          label: 'Current Month',
          data: data.map(s => s.currentMonthCost),
          backgroundColor: data.map((_, i) => this.barColors[i % this.barColors.length]),
          borderRadius: 4,
          borderSkipped: false as const,
          barPercentage: 0.7,
        },
        {
          label: 'Previous Month',
          data: data.map(s => s.previousMonthCost),
          backgroundColor: 'rgba(71, 85, 105, 0.4)',
          borderRadius: 4,
          borderSkipped: false as const,
          barPercentage: 0.7,
        },
      ],
    };
  });

  chartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'y',
    plugins: {
      legend: {
        display: true,
        position: 'top',
        align: 'end',
        labels: { color: '#94a3b8', font: { size: 11 }, boxWidth: 12, padding: 16 },
      },
      tooltip: {
        backgroundColor: '#1e293b',
        titleColor: '#f1f5f9',
        bodyColor: '#94a3b8',
        borderColor: '#334155',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 8,
        callbacks: {
          label: (ctx) => `${ctx.dataset.label ?? ''}: $${(ctx.parsed.x ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
        },
      },
    },
    scales: {
      x: {
        grid: { color: 'rgba(51, 65, 85, 0.3)' },
        ticks: { color: '#64748b', font: { size: 11 }, callback: (v) => `$${Number(v).toLocaleString()}` },
      },
      y: {
        grid: { display: false },
        ticks: { color: '#94a3b8', font: { size: 11 }, crossAlign: 'far' },
      },
    },
  };
}
