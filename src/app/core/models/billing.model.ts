export interface BillingHistoryRecord {
  date: string;
  serviceName: string;
  costAmount: number;
  currency: string;
}

export interface BillingDetailedRecord {
  date: string;
  serviceName: string;
  region: string | null;
  linkedAccountId: string | null;
  linkedAccountName: string | null;
  costAmount: number;
  currency: string;
  usageQuantity: number | null;
  usageUnit: string | null;
}

export interface BillingBreakdown {
  serviceName: string;
  totalCost: number;
}

export interface RegionCost {
  region: string;
  totalCost: number;
}

export interface LinkedAccountCost {
  linkedAccountId: string;
  linkedAccountName: string | null;
  totalCost: number;
}

export interface UsageSummary {
  serviceName: string;
  totalCost: number;
  totalUsage: number;
  usageUnit: string;
}

export interface BillingForecast {
  currentMonthSpend: number;
  projectedMonthEnd: number;
  currency: string;
}

export interface TenantDiscountResponse {
  oid: string;
  discountPercent: number;
  effectiveFrom: string;
  notes: string | null;
  createdBy: string;
  createdByEmail: string;
  active: boolean;
  createdAt: string;
}

export interface TenantDiscountRequest {
  discountPercent: number;
  effectiveFrom: string;
  notes?: string;
}
