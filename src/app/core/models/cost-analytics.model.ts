export interface CostAnalyticsResponse {
  period: CostPeriod;
  summary: CostSummary;
  dailyCostTrend: DailyCostTrend;
  providerBreakdown: ProviderCostBreakdown[];
  topServices: ServiceCostEntry[];
  costAnomalies: CostAnomaly[];
}

export interface CostPeriod {
  currentMonth: string;
  previousMonth: string;
  todayDate: string;
  daysElapsedInMonth: number;
  totalDaysInMonth: number;
}

export interface CostSummary {
  currentMonthSpend: number;
  previousMonthSpend: number;
  projectedMonthEnd: number;
  dailyAverage: number;
  previousMonthDailyAverage: number;
  changePercent: number;
  changeDirection: 'UP' | 'DOWN' | 'FLAT';
  currency: string;
  // Discount fields
  discountPercent: number;
  currentMonthDiscounted: number;
  previousMonthDiscounted: number;
  projectedDiscounted: number;
}

export interface DailyCostTrend {
  currentMonth: DailyCostEntry[];
  previousMonth: DailyCostEntry[];
}

export interface DailyCostEntry {
  date: string;
  cost: number;
}

export interface ProviderCostBreakdown {
  provider: string;
  displayName: string;
  currentMonthSpend: number;
  previousMonthSpend: number;
  changePercent: number;
  percentage: number;
}

export interface ServiceCostEntry {
  serviceName: string;
  currentMonthCost: number;
  previousMonthCost: number;
  changePercent: number;
  percentage: number;
}

export interface CostAnomaly {
  date: string;
  cost: number;
  dailyAverage: number;
  deviationPercent: number;
  flag: 'SPIKE' | 'DROP';
}