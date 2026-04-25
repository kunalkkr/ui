import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { forkJoin } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SuperAdminService } from '../services/super-admin.service';
import { CostAnalyticsResponse } from '../../../core/models/cost-analytics.model';
import { ProviderFilterGroup, AccountFilterItem } from '../../../core/models/dashboard.model';
import { CostSummaryCardsComponent } from '../../dashboard/widgets/cost-summary-cards.component';
import { CostTrendChartComponent } from '../../dashboard/widgets/cost-trend-chart.component';
import { ProviderBreakdownChartComponent } from '../../dashboard/widgets/provider-breakdown-chart.component';
import { TopServicesChartComponent } from '../../dashboard/widgets/top-services-chart.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';

interface TenantOption { oid: string; companyName: string; }

const ALL_TENANTS = '__all__';

@Component({
  selector: 'vy-sa-cost-analytics',
  standalone: true,
  imports: [
    FormsModule, MatFormFieldModule, MatSelectModule, MatCardModule, MatIconModule,
    MatProgressSpinnerModule,
    CostSummaryCardsComponent, CostTrendChartComponent,
    ProviderBreakdownChartComponent, TopServicesChartComponent,
    PageHeaderComponent,
  ],
  templateUrl: './sa-cost-analytics.component.html',
  styleUrl: './sa-cost-analytics.component.scss',
})
export class SaCostAnalyticsComponent implements OnInit {
  private readonly service = inject(SuperAdminService);

  readonly ALL_TENANTS = ALL_TENANTS;

  tenants = signal<TenantOption[]>([]);
  providers = signal<ProviderFilterGroup[]>([]);
  accounts = signal<AccountFilterItem[]>([]);
  data = signal<CostAnalyticsResponse | null>(null);
  loading = signal(false);

  selectedTenantId = signal<string>(ALL_TENANTS);
  selectedProvider = signal<string | null>(null);
  selectedAccountId = signal<string | null>(null);

  filterLabel = computed(() => {
    const id = this.selectedTenantId();
    if (id === ALL_TENANTS) return 'All tenants';
    return this.tenants().find(t => t.oid === id)?.companyName ?? '';
  });

  isAllTenants = computed(() => this.selectedTenantId() === ALL_TENANTS);

  ngOnInit(): void {
    forkJoin({
      tenants: this.service.getCostTenants(),
      filters: this.service.getCostFilters(),
    }).subscribe(({ tenants, filters }) => {
      this.tenants.set(tenants);
      this.providers.set(filters.providers);
    });

    this.loadCostData();
  }

  onTenantChange(value: string): void {
    this.selectedTenantId.set(value);
    this.selectedProvider.set(null);
    this.selectedAccountId.set(null);
    this.accounts.set([]);
    const tenantId = value === ALL_TENANTS ? undefined : value;
    this.service.getCostFilters(tenantId).subscribe(f => this.providers.set(f.providers));
    this.loadCostData();
  }

  onProviderChange(provider: string | null): void {
    this.selectedProvider.set(provider);
    this.selectedAccountId.set(null);
    if (provider) {
      const group = this.providers().find(p => p.provider === provider);
      this.accounts.set(group?.accounts ?? []);
    } else {
      this.accounts.set([]);
    }
    this.loadCostData();
  }

  onAccountChange(accountId: string | null): void {
    this.selectedAccountId.set(accountId);
    this.loadCostData();
  }

  private loadCostData(): void {
    this.loading.set(true);
    const tenantId = this.selectedTenantId() === ALL_TENANTS ? undefined : this.selectedTenantId();
    this.service
      .getCostAnalytics(tenantId, this.selectedProvider() ?? undefined, this.selectedAccountId() ?? undefined)
      .subscribe({
        next: d => { this.data.set(d); this.loading.set(false); },
        error: () => this.loading.set(false),
      });
  }
}
