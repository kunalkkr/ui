import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { LoadingSkeletonComponent } from '../../shared/components/loading-skeleton/loading-skeleton.component';
import { SavingsHeroComponent } from '../../shared/components/savings-hero/savings-hero.component';
import { SecurityGaugeComponent } from './widgets/security-gauge.component';
import { AgentHealthComponent } from './widgets/agent-health.component';
import { CostSummaryCardsComponent } from './widgets/cost-summary-cards.component';
import { CostTrendChartComponent } from './widgets/cost-trend-chart.component';
import { ProviderBreakdownChartComponent } from './widgets/provider-breakdown-chart.component';
import { TopServicesChartComponent } from './widgets/top-services-chart.component';
import { CostAnomaliesComponent } from './widgets/cost-anomalies.component';
import { MonthProgressComponent } from './widgets/month-progress.component';
import { DashboardService } from './services/dashboard.service';
import { DashboardStore } from './stores/dashboard.store';
import { LicenseStore } from '../../core/license/license.store';
import { DashboardFilterResponse, ProviderFilterGroup, AccountFilterItem } from '../../core/models';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'vy-dashboard',
  standalone: true,
  imports: [
    CommonModule, RouterLink,
    MatSelectModule, MatFormFieldModule, MatButtonModule, MatIconModule,
    PageHeaderComponent, KpiCardComponent, LoadingSkeletonComponent,
    SavingsHeroComponent,
    SecurityGaugeComponent, AgentHealthComponent,
    CostSummaryCardsComponent, CostTrendChartComponent, ProviderBreakdownChartComponent,
    TopServicesChartComponent, CostAnomaliesComponent, MonthProgressComponent,
  ],
  providers: [DashboardStore],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  readonly store = inject(DashboardStore);
  readonly licenseStore = inject(LicenseStore);
  private readonly dashboardService = inject(DashboardService);

  filters = signal<DashboardFilterResponse | null>(null);
  selectedProvider = signal<string>('');
  selectedAccountId = signal<string>('');
  promoDismissed = signal<boolean>(this.readPromoDismissed());

  readonly isFree = computed(() => this.licenseStore.tier() === 'FREE');
  readonly monitoringUnlocked = computed(() => this.licenseStore.monitoringUnlocked());

  ngOnInit(): void {
    this.loadFilters();
    this.loadData();
  }

  get providers(): ProviderFilterGroup[] { return this.filters()?.providers ?? []; }
  get accounts(): AccountFilterItem[] {
    const provider = this.providers.find(p => p.provider === this.selectedProvider());
    return provider?.accounts ?? [];
  }

  onProviderChange(provider: string): void {
    this.selectedProvider.set(provider);
    this.selectedAccountId.set('');
    this.loadData();
  }

  onAccountChange(accountId: string): void {
    this.selectedAccountId.set(accountId);
    this.loadData();
  }

  dismissPromo(): void {
    this.promoDismissed.set(true);
    try { localStorage.setItem('vy_dashboard_promo_dismissed', '1'); } catch {}
  }
  private readPromoDismissed(): boolean {
    try { return localStorage.getItem('vy_dashboard_promo_dismissed') === '1'; } catch { return false; }
  }

  private loadFilters(): void {
    this.dashboardService.getFilters().subscribe({
      next: filters => {
        this.filters.set(filters);
        this.store.setFilters(filters);
      },
    });
  }

  private loadData(): void {
    this.store.setLoading(true);
    this.store.setCostAnalyticsLoading(true);

    const params = this.buildParams();

    forkJoin({
      summary: this.dashboardService.getSummary(params),
      costAnalytics: this.dashboardService.getCostAnalytics(params),
    }).subscribe({
      next: ({ summary, costAnalytics }) => {
        this.store.setSummary(summary);
        this.store.setCostAnalytics(costAnalytics);
      },
      error: err => this.store.setError(err?.error?.message || 'Failed to load dashboard'),
    });
  }

  private buildParams(): { cloudProvider?: string; accountId?: string } | undefined {
    const params: { cloudProvider?: string; accountId?: string } = {};
    if (this.selectedProvider()) params.cloudProvider = this.selectedProvider();
    if (this.selectedAccountId()) params.accountId = this.selectedAccountId();
    return Object.keys(params).length > 0 ? params : undefined;
  }
}
