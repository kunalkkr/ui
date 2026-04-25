// Phase 11 Session 11 — public status page config.

export interface StatusPage {
  oid: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  logoUrl?: string | null;
  primaryColor: string;
  footerHtml?: string | null;
  showIncidentHistory: boolean;
  showUptimeHistoryDays: number;
  enabled: boolean;
  createdAt: string;
}

export interface PublicStatusPage {
  slug: string;
  title: string;
  subtitle?: string | null;
  logoUrl?: string | null;
  primaryColor: string;
  overallState: string;
  services: Array<{
    name: string;
    state: string;
    lastCheckedAt?: string | null;
  }>;
  incidents: Array<{
    oid: string;
    title: string;
    status: string;
    severity: string;
    openedAt: string;
    resolvedAt?: string | null;
  }>;
}
