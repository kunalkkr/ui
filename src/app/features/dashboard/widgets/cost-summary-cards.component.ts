import { Component, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { DecimalPipe } from '@angular/common';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';

/**
 * Cost overview KPI cards shown on the dashboard.
 *
 * Discount math has been removed (referrals are tracked separately and appear
 * on the invoice PDF, not in this summary). The cards now show raw cloud spend
 * figures: current month, projected month-end, daily average, previous month.
 */
@Component({
  selector: 'vy-cost-summary-cards',
  standalone: true,
  imports: [MatCardModule, MatIconModule, CurrencyFormatPipe, DecimalPipe],
  templateUrl: './cost-summary-cards.component.html',
  styleUrl: './cost-summary-cards.component.scss',
})
export class CostSummaryCardsComponent {
  currentMonthSpend = input(0);
  previousMonthSpend = input(0);
  projectedMonthEnd = input(0);
  dailyAverage = input(0);
  previousDailyAverage = input(0);
  changePercent = input(0);
}
