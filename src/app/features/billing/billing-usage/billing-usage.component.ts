import { Component, effect, inject, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';
import { BillingService } from '../services/billing.service';
import { UsageSummary } from '../../../core/models';

@Component({
  selector: 'vy-billing-usage',
  standalone: true,
  imports: [MatTableModule, MatCardModule, MatIconModule, CurrencyFormatPipe],
  templateUrl: './billing-usage.component.html',
  styleUrl: './billing-usage.component.scss',
})
export class BillingUsageComponent {
  private readonly billingService = inject(BillingService);

  start = input.required<string>();
  end = input.required<string>();

  displayedColumns = ['serviceName', 'totalCost', 'totalUsage', 'usageUnit'];
  records = signal<UsageSummary[]>([]);

  constructor() {
    effect(() => {
      const s = this.start();
      const e = this.end();
      this.loadData(s, e);
    });
  }

  private loadData(start: string, end: string): void {
    this.billingService.getUsageSummary(start, end).subscribe(data => {
      this.records.set(data);
    });
  }

  formatUsage(value: number): string {
    if (value >= 1_000_000) return (value / 1_000_000).toFixed(2) + 'M';
    if (value >= 1_000) return (value / 1_000).toFixed(2) + 'K';
    return value.toFixed(2);
  }
}
