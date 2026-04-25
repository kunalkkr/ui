import { Component, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { DecimalPipe } from '@angular/common';
import { CostAnomaly } from '../../../core/models';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';

@Component({
  selector: 'vy-cost-anomalies',
  standalone: true,
  imports: [MatCardModule, MatIconModule, CurrencyFormatPipe, DecimalPipe],
  template: `
    <mat-card class="anomaly-card">
      <div class="anomaly-header">
        <h3 class="chart-title">Cost Anomalies</h3>
        @if (anomalies().length > 0) {
          <span class="anomaly-count">{{ anomalies().length }} detected</span>
        }
      </div>
      @if (anomalies().length === 0) {
        <div class="empty-state">
          <mat-icon>check_circle</mat-icon>
          <p>No cost anomalies detected this month</p>
        </div>
      } @else {
        <div class="anomaly-list">
          @for (a of anomalies(); track a.date) {
            <div class="anomaly-item" [class.spike]="a.flag === 'SPIKE'" [class.drop]="a.flag === 'DROP'">
              <div class="anomaly-item__icon">
                <mat-icon>{{ a.flag === 'SPIKE' ? 'trending_up' : 'trending_down' }}</mat-icon>
              </div>
              <div class="anomaly-item__info">
                <span class="anomaly-date">{{ formatDate(a.date) }}</span>
                <span class="anomaly-type">{{ a.flag === 'SPIKE' ? 'Cost Spike' : 'Cost Drop' }}</span>
              </div>
              <div class="anomaly-item__stats">
                <span class="anomaly-cost">{{ a.cost | currencyFormat }}</span>
                <span class="anomaly-deviation" [class.spike]="a.flag === 'SPIKE'" [class.drop]="a.flag === 'DROP'">
                  {{ a.deviationPercent > 0 ? '+' : '' }}{{ a.deviationPercent | number:'1.1-1' }}% vs avg
                </span>
              </div>
              <div class="anomaly-item__avg">
                <span class="avg-label">Avg</span>
                <span class="avg-value">{{ a.dailyAverage | currencyFormat }}</span>
              </div>
            </div>
          }
        </div>
      }
    </mat-card>
  `,
  styles: [`
    .anomaly-card { padding: 20px; background: var(--vy-bg-surface); border: 1px solid var(--vy-border); border-radius: 12px; }
    .anomaly-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
    .chart-title { font-size: 15px; font-weight: 600; color: var(--vy-text-primary); margin: 0; }
    .anomaly-count {
      font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 10px;
      background: rgba(239, 68, 68, 0.1); color: var(--vy-error);
    }
    .empty-state {
      display: flex; flex-direction: column; align-items: center; padding: 24px 0; color: var(--vy-text-muted);
      mat-icon { font-size: 32px; width: 32px; height: 32px; color: var(--vy-success); margin-bottom: 6px; }
      p { margin: 0; font-size: 12px; }
    }
    .anomaly-list { display: flex; flex-direction: column; gap: 0; }
    .anomaly-item {
      display: flex; align-items: center; gap: 10px; padding: 9px 0;
      border-bottom: 1px solid rgba(51, 65, 85, 0.3);
      &:last-child { border-bottom: none; }
    }
    .anomaly-item__icon {
      width: 32px; height: 32px; border-radius: 7px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      mat-icon { font-size: 16px; width: 16px; height: 16px; }
    }
    .anomaly-item.spike .anomaly-item__icon { background: rgba(239, 68, 68, 0.1); mat-icon { color: var(--vy-error); } }
    .anomaly-item.drop .anomaly-item__icon { background: rgba(16, 185, 129, 0.1); mat-icon { color: var(--vy-success); } }
    .anomaly-item__info { flex: 1; min-width: 0; }
    .anomaly-date { display: block; font-size: 12px; font-weight: 500; color: var(--vy-text-primary); }
    .anomaly-type { font-size: 10px; color: var(--vy-text-muted); }
    .anomaly-item__stats { text-align: right; }
    .anomaly-cost { display: block; font-size: 13px; font-weight: 700; color: var(--vy-text-primary); }
    .anomaly-deviation { font-size: 10px; font-weight: 600; &.spike { color: var(--vy-error); } &.drop { color: var(--vy-success); } }
    .anomaly-item__avg { text-align: right; padding-left: 10px; border-left: 1px solid var(--vy-border); }
    .avg-label { display: block; font-size: 9px; color: var(--vy-text-muted); text-transform: uppercase; letter-spacing: 0.5px; }
    .avg-value { font-size: 11px; font-weight: 600; color: var(--vy-text-secondary); }
    @media (max-width: 768px) {
      .anomaly-card { padding: 16px; }
      .anomaly-header { margin-bottom: 10px; }
      .chart-title { font-size: 14px; }
      .anomaly-item { gap: 8px; padding: 7px 0; }
      .anomaly-item__icon { width: 28px; height: 28px; mat-icon { font-size: 14px; width: 14px; height: 14px; } }
      .anomaly-date { font-size: 11px; }
      .anomaly-cost { font-size: 12px; }
    }
    @media (max-width: 480px) {
      .anomaly-card { padding: 12px; }
      .anomaly-item { flex-wrap: wrap; }
      .anomaly-item__avg { border-left: none; padding-left: 0; }
    }
  `],
})
export class CostAnomaliesComponent {
  anomalies = input<CostAnomaly[]>([]);

  formatDate(dateStr: string): string {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
}
