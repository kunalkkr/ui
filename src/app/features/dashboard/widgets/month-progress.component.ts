import { Component, input, computed } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';

@Component({
  selector: 'vy-month-progress',
  standalone: true,
  imports: [MatCardModule, MatIconModule, CurrencyFormatPipe],
  template: `
    <mat-card class="progress-card">
      <div class="progress-header">
        <h3 class="card-title">Month Progress</h3>
        <span class="month-label">{{ currentMonth() }}</span>
      </div>
      <div class="progress-bar-wrap">
        <div class="progress-bar">
          <div class="progress-bar__fill" [style.width.%]="progress()"></div>
        </div>
        <div class="progress-labels">
          <span>Day {{ daysElapsed() }}</span>
          <span>{{ progress() }}%</span>
          <span>Day {{ totalDays() }}</span>
        </div>
      </div>
      <div class="spend-comparison">
        <div class="spend-item">
          <span class="spend-item__label">Spent so far</span>
          <span class="spend-item__value">{{ currentSpend() | currencyFormat }}</span>
        </div>
        <div class="spend-divider">
          <mat-icon>arrow_forward</mat-icon>
        </div>
        <div class="spend-item">
          <span class="spend-item__label">Projected end</span>
          <span class="spend-item__value spend-item__value--projected">{{ projectedSpend() | currencyFormat }}</span>
        </div>
      </div>
      <div class="daily-avg">
        <mat-icon>schedule</mat-icon>
        <span>Daily average: <strong>{{ dailyAvg() | currencyFormat }}</strong></span>
      </div>
    </mat-card>
  `,
  styles: [`
    .progress-card { padding: 20px; background: var(--vy-bg-surface); border: 1px solid var(--vy-border); border-radius: 12px; }
    .progress-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
    .card-title { font-size: 15px; font-weight: 600; color: var(--vy-text-primary); margin: 0; }
    .month-label { font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 10px; background: rgba(99, 102, 241, 0.1); color: var(--vy-primary); }
    .progress-bar-wrap { margin-bottom: 16px; }
    .progress-bar { height: 6px; background: var(--vy-bg-elevated); border-radius: 3px; overflow: hidden; }
    .progress-bar__fill { height: 100%; border-radius: 3px; background: linear-gradient(90deg, #6366f1, #8b5cf6); transition: width 0.8s ease; }
    .progress-labels { display: flex; justify-content: space-between; margin-top: 5px; font-size: 10px; color: var(--vy-text-muted); }
    .spend-comparison { display: flex; align-items: center; gap: 10px; padding: 12px; background: var(--vy-bg-primary); border-radius: 8px; margin-bottom: 10px; }
    .spend-item { flex: 1; }
    .spend-item__label { display: block; font-size: 10px; color: var(--vy-text-muted); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 3px; }
    .spend-item__value { font-size: 16px; font-weight: 700; color: var(--vy-text-primary); }
    .spend-item__value--projected { color: var(--vy-primary); }
    .spend-divider { color: var(--vy-text-muted); mat-icon { font-size: 16px; width: 16px; height: 16px; } }
    .daily-avg {
      display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--vy-text-secondary);
      mat-icon { font-size: 14px; width: 14px; height: 14px; color: var(--vy-text-muted); }
      strong { color: var(--vy-text-primary); }
    }
    @media (max-width: 768px) {
      .progress-card { padding: 16px; }
      .progress-header { margin-bottom: 10px; }
      .card-title { font-size: 14px; }
      .progress-bar-wrap { margin-bottom: 12px; }
      .spend-comparison { padding: 10px; gap: 8px; margin-bottom: 8px; }
      .spend-item__value { font-size: 14px; }
      .spend-item__label { font-size: 9px; }
      .daily-avg { font-size: 11px; }
    }
    @media (max-width: 480px) {
      .progress-card { padding: 12px; }
    }
  `],
})
export class MonthProgressComponent {
  currentMonth = input('');
  daysElapsed = input(0);
  totalDays = input(0);
  currentSpend = input(0);
  projectedSpend = input(0);
  dailyAvg = input(0);

  progress = computed(() => {
    const total = this.totalDays();
    if (!total) return 0;
    return Math.round((this.daysElapsed() / total) * 100);
  });
}
