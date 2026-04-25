import { Component, input, computed } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { DecimalPipe } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { ProviderCostBreakdown } from '../../../core/models';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';

@Component({
  selector: 'vy-provider-breakdown-chart',
  standalone: true,
  imports: [MatCardModule, MatIconModule, BaseChartDirective, CurrencyFormatPipe, DecimalPipe],
  template: `
    <mat-card class="chart-card">
      <h3 class="chart-title">Cost by Cloud Provider</h3>
      @if (providers().length === 0) {
        <p class="no-data">No provider data available</p>
      } @else {
        <div class="provider-layout">
          <div class="chart-wrap">
            <canvas baseChart
              [datasets]="chartConfig().datasets"
              [labels]="chartConfig().labels"
              [options]="chartOptions"
              type="doughnut">
            </canvas>
          </div>
          <div class="provider-list">
            @for (p of providers(); track p.provider) {
              <div class="provider-item">
                <div class="provider-item__header">
                  <span class="provider-dot" [style.background]="getProviderColor(p.provider)"></span>
                  <span class="provider-name">{{ p.displayName }}</span>
                </div>
                <div class="provider-item__stats">
                  <span class="provider-amount">{{ p.currentMonthSpend | currencyFormat }}</span>
                  <span class="provider-pct">{{ p.percentage | number:'1.1-1' }}%</span>
                  <span class="provider-change" [class.up]="p.changePercent > 0" [class.down]="p.changePercent < 0">
                    <mat-icon>{{ p.changePercent > 0 ? 'trending_up' : p.changePercent < 0 ? 'trending_down' : 'trending_flat' }}</mat-icon>
                    {{ p.changePercent > 0 ? '+' : '' }}{{ p.changePercent | number:'1.1-1' }}%
                  </span>
                </div>
                <div class="provider-bar">
                  <div class="provider-bar__fill" [style.width.%]="p.percentage" [style.background]="getProviderColor(p.provider)"></div>
                </div>
              </div>
            }
          </div>
        </div>
      }
    </mat-card>
  `,
  styles: [`
    .chart-card { padding: 20px; background: var(--vy-bg-surface); border: 1px solid var(--vy-border); border-radius: 12px; }
    .chart-title { font-size: 15px; font-weight: 600; color: var(--vy-text-primary); margin: 0 0 16px; }
    .no-data { color: var(--vy-text-muted); text-align: center; padding: 24px 0; font-size: 13px; }
    .provider-layout { display: flex; align-items: center; gap: 20px; }
    .chart-wrap { width: 160px; height: 160px; flex-shrink: 0; }
    .provider-list { flex: 1; display: flex; flex-direction: column; gap: 12px; }
    .provider-item__header { display: flex; align-items: center; gap: 7px; margin-bottom: 3px; }
    .provider-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
    .provider-name { font-size: 12px; font-weight: 500; color: var(--vy-text-primary); }
    .provider-item__stats { display: flex; align-items: center; gap: 10px; margin-bottom: 5px; }
    .provider-amount { font-size: 14px; font-weight: 700; color: var(--vy-text-primary); }
    .provider-pct { font-size: 11px; color: var(--vy-text-muted); }
    .provider-change {
      display: flex; align-items: center; gap: 2px; font-size: 11px; font-weight: 600;
      mat-icon { font-size: 13px; width: 13px; height: 13px; }
      &.up { color: var(--vy-error); }
      &.down { color: var(--vy-success); }
    }
    .provider-bar { height: 3px; background: var(--vy-bg-elevated); border-radius: 2px; overflow: hidden; }
    .provider-bar__fill { height: 100%; border-radius: 2px; transition: width 0.6s ease; }
    @media (max-width: 768px) {
      .chart-card { padding: 16px; }
      .chart-title { font-size: 14px; margin: 0 0 12px; }
      .provider-layout { gap: 16px; }
      .chart-wrap { width: 130px; height: 130px; }
      .provider-list { gap: 10px; }
      .provider-amount { font-size: 13px; }
      .provider-item__stats { gap: 8px; }
    }
    @media (max-width: 480px) {
      .chart-card { padding: 12px; }
      .provider-layout { flex-direction: column; align-items: stretch; }
      .chart-wrap { width: 120px; height: 120px; align-self: center; }
    }
  `],
})
export class ProviderBreakdownChartComponent {
  providers = input<ProviderCostBreakdown[]>([]);

  private readonly providerColors: Record<string, string> = {
    'AWS': '#f59e0b',
    'AZURE': '#3b82f6',
    'GCP': '#ef4444',
  };

  getProviderColor(provider: string): string {
    return this.providerColors[provider] ?? '#6366f1';
  }

  chartConfig = computed(() => {
    const data = this.providers();
    return {
      labels: data.map(p => p.displayName),
      datasets: [{
        data: data.map(p => p.currentMonthSpend),
        backgroundColor: data.map(p => this.getProviderColor(p.provider)),
        borderWidth: 0,
        hoverOffset: 6,
      }],
    };
  });

  chartOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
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
        callbacks: {
          label: (ctx) => `$${ctx.parsed.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
        },
      },
    },
  };
}