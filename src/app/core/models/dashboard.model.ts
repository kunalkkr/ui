export interface DashboardFilterResponse {
  providers: ProviderFilterGroup[];
}

export interface ProviderFilterGroup {
  provider: string;
  providerCode: number;
  displayName: string;
  accounts: AccountFilterItem[];
}

export interface AccountFilterItem {
  accountId: string;
  accountName: string;
  region: string;
  status: string;
}

export interface DashboardSummary {
  totalSpend: number;
  projectedSpend: number;
  currency: string;
  securityScore: number;
  securityGrade: string;
  openFindings: number;
  totalAgents: number;
  onlineAgents: number;
  healthStatus: string;
  openAlerts: number;
  severityDistribution: Record<string, number>;
}
