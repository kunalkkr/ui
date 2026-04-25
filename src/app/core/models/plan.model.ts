/**
 * Central config for plan tiers.
 *
 * Pricing model change: plans are sold on monitoring-platform VALUE, not on
 * cloud-bill discount. Referral discounts on cloud invoices are a separate
 * system that applies regardless of plan tier.
 *
 * Each tier specifies:
 *   - monthly/annual price
 *   - capacity limits (agents, services, retention)
 *   - feature flags (incidents, on-call, AI RCA, integrations, SSO, …)
 */

export type PlanTier = 'FREE' | 'STARTER' | 'GROWTH' | 'ENTERPRISE';

export interface PlanFeatures {
  /** Native incident tracking + postmortems. */
  incidents: boolean;
  /** Email alert delivery. */
  emailAlerts: boolean;
  /** Slack / PagerDuty / generic webhook integrations. */
  integrations: boolean;
  /** On-call schedules and escalation chains. */
  onCall: boolean;
  /** AI root-cause analysis on incidents. */
  aiRca: boolean;
  /** Auto-healing runbooks (auto-fix). */
  autoHealing: boolean;
  /** Natural-language command ("Ask AI"). */
  nlCommand: boolean;
  /** CIS / NIST compliance scans. */
  compliance: boolean;
  /** Custom domain on public status pages. */
  customDomain: boolean;
  /** SSO / SAML / SCIM. */
  sso: boolean;
  /** SOC 2 report available on request. */
  soc2: boolean;
  /** Dedicated customer success manager. */
  dedicatedCsm: boolean;
}

export interface PlanLimits {
  /** Max registered agents. 'unlimited' = no cap. */
  maxAgents: number | 'unlimited';
  /** Max monitored services across all agents. */
  maxServices: number | 'unlimited';
  /** Metric data retention in days. */
  metricRetentionDays: number;
  /** Log retention in days. */
  logRetentionDays: number;
  /** Audit log retention in days. */
  auditRetentionDays: number;
  /** Public status pages allowed. 'unlimited' = no cap. */
  statusPages: number | 'unlimited';
  /** Natural-language AI calls per month. */
  llmCallsPerMonth: number | 'unlimited';
}

export type SupportLevel = 'community' | 'standard' | 'priority' | '24x7';

export interface PlanTierConfig {
  code: PlanTier;
  label: string;
  icon: string;
  /** Pricing. 'custom' means "contact sales". */
  monthlyPrice: number | 'custom';
  /** Price per month when billed annually (usually 20% off monthly). */
  annualPriceMonthly: number | 'custom';
  /** Short positioning tagline shown on the pricing card. */
  tagline: string;
  /** Longer description for My Plan hero. */
  description: string;
  /** Feature checklist (order preserved). */
  features: PlanFeatures;
  /** Capacity limits. */
  limits: PlanLimits;
  /** Support tier. */
  support: SupportLevel;
  /** When true, show "Most popular" ribbon. */
  popular?: boolean;
  /** Key bullet list for the compact card view on the compare page. */
  highlights: string[];
}

export const PLAN_CONFIG: Record<PlanTier, PlanTierConfig> = {
  FREE: {
    code: 'FREE',
    label: 'Free',
    icon: '🆓',
    monthlyPrice: 0,
    annualPriceMonthly: 0,
    tagline: 'For hobbyists & trials',
    description: 'Try every feature on a single agent. No credit card needed.',
    features: {
      incidents: false,
      emailAlerts: false,
      integrations: false,
      onCall: false,
      aiRca: false,
      autoHealing: false,
      nlCommand: false,
      compliance: false,
      customDomain: false,
      sso: false,
      soc2: false,
      dedicatedCsm: false,
    },
    limits: {
      maxAgents: 1,
      maxServices: 5,
      metricRetentionDays: 7,
      logRetentionDays: 1,
      auditRetentionDays: 7,
      statusPages: 0,
      llmCallsPerMonth: 0,
    },
    support: 'community',
    highlights: [
      '1 agent',
      '7-day metric retention',
      'Service uptime checks',
      'Community support',
    ],
  },
  STARTER: {
    code: 'STARTER',
    label: 'Starter',
    icon: '⚡',
    monthlyPrice: 99,
    annualPriceMonthly: 79,
    tagline: 'For small teams',
    description: 'Monitor up to 10 agents with incident tracking, email alerts, and compliance scans.',
    features: {
      incidents: true,
      emailAlerts: true,
      integrations: false,
      onCall: false,
      aiRca: false,
      autoHealing: false,
      nlCommand: true,
      compliance: true,
      customDomain: false,
      sso: false,
      soc2: false,
      dedicatedCsm: false,
    },
    limits: {
      maxAgents: 10,
      maxServices: 50,
      metricRetentionDays: 30,
      logRetentionDays: 7,
      auditRetentionDays: 30,
      statusPages: 1,
      llmCallsPerMonth: 100,
    },
    support: 'standard',
    highlights: [
      '10 agents · 50 services',
      '30-day metric retention',
      'Incident tracking',
      'Email alerts',
      '1 public status page',
    ],
  },
  GROWTH: {
    code: 'GROWTH',
    label: 'Growth',
    icon: '💎',
    monthlyPrice: 299,
    annualPriceMonthly: 239,
    tagline: 'For growing companies',
    description: 'Everything in Starter, plus on-call, Slack/PagerDuty, AI root-cause, and auto-healing.',
    popular: true,
    features: {
      incidents: true,
      emailAlerts: true,
      integrations: true,
      onCall: true,
      aiRca: true,
      autoHealing: true,
      nlCommand: true,
      compliance: true,
      customDomain: true,
      sso: false,
      soc2: false,
      dedicatedCsm: false,
    },
    limits: {
      maxAgents: 50,
      maxServices: 250,
      metricRetentionDays: 90,
      logRetentionDays: 30,
      auditRetentionDays: 90,
      statusPages: 5,
      llmCallsPerMonth: 500,
    },
    support: 'priority',
    highlights: [
      '50 agents · 250 services',
      '90-day metric retention',
      'On-call & escalation',
      'Slack / PagerDuty / webhooks',
      'AI RCA + auto-heal',
      '5 status pages · custom domain',
    ],
  },
  ENTERPRISE: {
    code: 'ENTERPRISE',
    label: 'Enterprise',
    icon: '👑',
    monthlyPrice: 'custom',
    annualPriceMonthly: 'custom',
    tagline: 'For large teams',
    description: 'Unlimited scale with SSO, SOC 2, priority support, and a dedicated success manager.',
    features: {
      incidents: true,
      emailAlerts: true,
      integrations: true,
      onCall: true,
      aiRca: true,
      autoHealing: true,
      nlCommand: true,
      compliance: true,
      customDomain: true,
      sso: true,
      soc2: true,
      dedicatedCsm: true,
    },
    limits: {
      maxAgents: 'unlimited',
      maxServices: 'unlimited',
      metricRetentionDays: 365,
      logRetentionDays: 90,
      auditRetentionDays: 365,
      statusPages: 'unlimited',
      llmCallsPerMonth: 'unlimited',
    },
    support: '24x7',
    highlights: [
      'Unlimited agents & services',
      '1-year metric retention',
      'SSO / SAML / SCIM',
      'SOC 2 report',
      '24/7 priority support',
      'Dedicated success manager',
    ],
  },
};

export const PLAN_ORDER: PlanTier[] = ['FREE', 'STARTER', 'GROWTH', 'ENTERPRISE'];

/** Any keyed feature on PlanFeatures, for runtime checks. */
export type PlanFeatureKey = keyof PlanFeatures;

/** Any keyed capacity limit on PlanLimits, for runtime checks. */
export type PlanLimitKey = keyof PlanLimits;

/** Match backend `licensePlan` string to our tier. */
export function resolveTier(backendPlan: string | null | undefined): PlanTier {
  if (!backendPlan) return 'FREE';
  const p = backendPlan.toUpperCase();
  if (p.includes('ENTERPRISE')) return 'ENTERPRISE';
  if (p.includes('GROWTH') || p.includes('PROFESSIONAL') || p.includes('PRO')) return 'GROWTH';
  if (p.includes('STARTER')) return 'STARTER';
  return 'FREE';
}

/** Does the given tier unlock this feature? */
export function tierHasFeature(tier: PlanTier, key: PlanFeatureKey): boolean {
  return PLAN_CONFIG[tier].features[key] === true;
}

/** Compare two tiers by position (higher index = higher tier). */
export function isUpgrade(from: PlanTier, to: PlanTier): boolean {
  return PLAN_ORDER.indexOf(to) > PLAN_ORDER.indexOf(from);
}

/** Lowest tier that unlocks the given feature. Returns null if even Enterprise can't. */
export function minTierForFeature(key: PlanFeatureKey): PlanTier | null {
  for (const tier of PLAN_ORDER) {
    if (PLAN_CONFIG[tier].features[key]) return tier;
  }
  return null;
}

/**
 * Next suggested upgrade tier for a user currently on `current`.
 * Returns the tier immediately above, or null if already on Enterprise.
 */
export function nextTier(current: PlanTier): PlanTier | null {
  const idx = PLAN_ORDER.indexOf(current);
  if (idx < 0 || idx >= PLAN_ORDER.length - 1) return null;
  return PLAN_ORDER[idx + 1];
}

/** Format a numeric price/limit for display. Returns "Unlimited", "Custom", or a formatted number. */
export function formatLimit(v: number | 'unlimited'): string {
  if (v === 'unlimited') return 'Unlimited';
  return v.toLocaleString();
}

export function formatPrice(v: number | 'custom'): string {
  if (v === 'custom') return 'Custom';
  if (v === 0) return '$0';
  return `$${v.toLocaleString()}`;
}
