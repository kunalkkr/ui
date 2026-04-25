import { computed } from '@angular/core';
import { signalStore, withState, withComputed, withMethods, patchState } from '@ngrx/signals';
import {
  DashboardSummary, DashboardFilterResponse,
  CostAnalyticsResponse, CostPeriod, CostSummary,
  DailyCostTrend, ProviderCostBreakdown, ServiceCostEntry, CostAnomaly,
} from '../../../core/models';

interface DashboardState {
  summary: DashboardSummary | null;
  filters: DashboardFilterResponse | null;
  costAnalytics: CostAnalyticsResponse | null;
  loading: boolean;
  costAnalyticsLoading: boolean;
  error: string | null;
}

const initialState: DashboardState = {
  summary: null,
  filters: null,
  costAnalytics: null,
  loading: false,
  costAnalyticsLoading: false,
  error: null,
};

export const DashboardStore = signalStore(
  withState(initialState),
  withComputed(({ summary, costAnalytics }) => ({
    // Existing summary computed signals
    totalSpend: computed(() => summary()?.totalSpend ?? 0),
    projectedSpend: computed(() => summary()?.projectedSpend ?? 0),
    currency: computed(() => summary()?.currency ?? 'USD'),
    securityScore: computed(() => summary()?.securityScore ?? 0),
    securityGrade: computed(() => summary()?.securityGrade ?? '-'),
    openFindings: computed(() => summary()?.openFindings ?? 0),
    totalAgents: computed(() => summary()?.totalAgents ?? 0),
    onlineAgents: computed(() => summary()?.onlineAgents ?? 0),
    healthStatus: computed(() => summary()?.healthStatus ?? '-'),
    openAlerts: computed(() => summary()?.openAlerts ?? 0),
    severityDistribution: computed(() => summary()?.severityDistribution ?? {}),

    // Cost analytics computed signals
    costPeriod: computed<CostPeriod | null>(() => costAnalytics()?.period ?? null),
    costSummary: computed<CostSummary | null>(() => costAnalytics()?.summary ?? null),
    dailyCostTrend: computed<DailyCostTrend | null>(() => costAnalytics()?.dailyCostTrend ?? null),
    providerBreakdown: computed<ProviderCostBreakdown[]>(() => costAnalytics()?.providerBreakdown ?? []),
    topServices: computed<ServiceCostEntry[]>(() => costAnalytics()?.topServices ?? []),
    costAnomalies: computed<CostAnomaly[]>(() => costAnalytics()?.costAnomalies ?? []),

    // Derived cost signals
    currentMonthSpend: computed(() => costAnalytics()?.summary?.currentMonthSpend ?? 0),
    previousMonthSpend: computed(() => costAnalytics()?.summary?.previousMonthSpend ?? 0),
    projectedMonthEnd: computed(() => costAnalytics()?.summary?.projectedMonthEnd ?? 0),
    dailyAverage: computed(() => costAnalytics()?.summary?.dailyAverage ?? 0),
    previousDailyAverage: computed(() => costAnalytics()?.summary?.previousMonthDailyAverage ?? 0),
    costChangePercent: computed(() => costAnalytics()?.summary?.changePercent ?? 0),
    costChangeDirection: computed<'UP' | 'DOWN' | 'FLAT'>(() => costAnalytics()?.summary?.changeDirection ?? 'FLAT'),
    daysElapsed: computed(() => costAnalytics()?.period?.daysElapsedInMonth ?? 0),
    totalDaysInMonth: computed(() => costAnalytics()?.period?.totalDaysInMonth ?? 0),
    monthProgress: computed(() => {
      const period = costAnalytics()?.period;
      if (!period) return 0;
      return Math.round((period.daysElapsedInMonth / period.totalDaysInMonth) * 100);
    }),
    hasAnomalies: computed(() => (costAnalytics()?.costAnomalies?.length ?? 0) > 0),
    anomalyCount: computed(() => costAnalytics()?.costAnomalies?.length ?? 0),
    spikeCount: computed(() => costAnalytics()?.costAnomalies?.filter(a => a.flag === 'SPIKE').length ?? 0),
    dropCount: computed(() => costAnalytics()?.costAnomalies?.filter(a => a.flag === 'DROP').length ?? 0),
  })),
  withMethods((store) => ({
    setLoading(loading: boolean): void {
      patchState(store, { loading });
    },
    setSummary(summary: DashboardSummary): void {
      patchState(store, { summary, loading: false, error: null });
    },
    setFilters(filters: DashboardFilterResponse): void {
      patchState(store, { filters });
    },
    setCostAnalytics(costAnalytics: CostAnalyticsResponse): void {
      patchState(store, { costAnalytics, costAnalyticsLoading: false, error: null });
    },
    setCostAnalyticsLoading(costAnalyticsLoading: boolean): void {
      patchState(store, { costAnalyticsLoading });
    },
    setError(error: string): void {
      patchState(store, { error, loading: false, costAnalyticsLoading: false });
    },
  })),
);