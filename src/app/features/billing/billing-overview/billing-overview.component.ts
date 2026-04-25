import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatInputModule } from '@angular/material/input';
import { MatNativeDateModule } from '@angular/material/core';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card.component';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';
import { BillingHistoryComponent } from '../billing-history/billing-history.component';
import { BillingBreakdownComponent } from '../billing-breakdown/billing-breakdown.component';
import { BillingRegionComponent } from '../billing-region/billing-region.component';
import { BillingUsageComponent } from '../billing-usage/billing-usage.component';
import { BillingService } from '../services/billing.service';
import { BillingForecast } from '../../../core/models';

@Component({
  selector: 'vy-billing-overview',
  standalone: true,
  imports: [
    FormsModule,
    MatTabsModule, MatFormFieldModule, MatDatepickerModule, MatInputModule, MatNativeDateModule,
    PageHeaderComponent, KpiCardComponent, CurrencyFormatPipe,
    BillingHistoryComponent, BillingBreakdownComponent,
    BillingRegionComponent, BillingUsageComponent,
  ],
  templateUrl: './billing-overview.component.html',
  styleUrl: './billing-overview.component.scss',
})
export class BillingOverviewComponent implements OnInit {
  private readonly billingService = inject(BillingService);
  forecast = signal<BillingForecast | null>(null);

  /** Date range: default to current month (first day to today) */
  startDate = signal<Date>(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  endDate = signal<Date>(new Date());

  /** Formatted date strings for passing to child components */
  startStr = computed(() => this.formatDate(this.startDate()));
  endStr = computed(() => this.formatDate(this.endDate()));

  ngOnInit(): void {
    this.billingService.getForecast().subscribe({
      next: data => this.forecast.set(data),
    });
  }

  onStartDateChange(date: Date): void {
    this.startDate.set(date);
  }

  onEndDateChange(date: Date): void {
    this.endDate.set(date);
  }

  private formatDate(d: Date): string {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
