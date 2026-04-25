import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { LicenseStore } from '../../../core/license/license.store';
import { PLAN_CONFIG, PLAN_ORDER, PlanTier, formatLimit, formatPrice } from '../../../core/models/plan.model';

type BillingCycle = 'monthly' | 'annual';

interface MatrixRow {
  label: string;
  values: Record<PlanTier, string | boolean>;
}
interface MatrixSection {
  title: string;
  rows: MatrixRow[];
}

/**
 * Plans → Compare & Upgrade page.
 *
 * Feature-first pricing (no discount math). The backend license endpoint is
 * not consumed here — we read the current tier from the LicenseStore to mark
 * the "Current plan" state on the active card. All tiering data comes from
 * PLAN_CONFIG.
 */
@Component({
  selector: 'vy-compare',
  standalone: true,
  imports: [CommonModule, RouterLink, MatButtonModule, MatIconModule, MatTooltipModule],
  templateUrl: './compare.component.html',
  styleUrl: './compare.component.scss',
})
export class CompareComponent {
  readonly licenseStore = inject(LicenseStore);
  private readonly router = inject(Router);

  readonly tiers = PLAN_ORDER;
  readonly configFor = (t: PlanTier) => PLAN_CONFIG[t];
  readonly billing = signal<BillingCycle>('annual');

  readonly currentTier = computed(() => this.licenseStore.tier());

  /** Price formatted for the currently-selected billing cycle. */
  priceFor(t: PlanTier): { amount: string; cadence: string; note: string | null } {
    const cfg = PLAN_CONFIG[t];
    if (cfg.monthlyPrice === 'custom') {
      return { amount: "Let's talk", cadence: '', note: 'Pricing tailored to your team' };
    }
    if (cfg.monthlyPrice === 0) {
      return { amount: '$0', cadence: '/ forever', note: 'No credit card needed' };
    }
    if (this.billing() === 'annual') {
      const monthly = typeof cfg.annualPriceMonthly === 'number' ? cfg.annualPriceMonthly : cfg.monthlyPrice;
      const bumpNote = typeof cfg.monthlyPrice === 'number' ? `${formatPrice(cfg.monthlyPrice)}/mo billed monthly` : null;
      return { amount: formatPrice(monthly), cadence: '/ mo, billed annually', note: bumpNote };
    }
    return { amount: formatPrice(cfg.monthlyPrice), cadence: '/ mo', note: 'Switch to annual and save 20%' };
  }

  /** CTA copy for each plan's button. */
  ctaLabelFor(t: PlanTier): string {
    if (t === this.currentTier()) return 'Current plan';
    if (t === 'ENTERPRISE') return 'Contact sales';
    if (t === 'FREE') return 'Downgrade to Free';
    return 'Start 14-day trial';
  }

  ctaVariantFor(t: PlanTier): 'primary' | 'ghost' {
    if (t === this.currentTier()) return 'ghost';
    if (PLAN_CONFIG[t].popular) return 'primary';
    return 'ghost';
  }

  onPick(tier: PlanTier): void {
    if (tier === this.currentTier()) return;
    if (tier === 'ENTERPRISE') {
      this.router.navigate(['/contact'], { queryParams: { topic: 'enterprise' } });
      return;
    }
    if (tier === 'FREE') {
      this.router.navigate(['/contact'], { queryParams: { topic: 'downgrade' } });
      return;
    }
    const cycle = this.billing();
    this.router.navigate(['/contact'], { queryParams: { topic: 'trial', tier, billing: cycle } });
  }

  /** Static feature-comparison matrix rendered under the plan cards. */
  readonly matrix: MatrixSection[] = [
    {
      title: 'Capacity & retention',
      rows: [
        { label: 'Monitored agents', values: this.capacityRow('maxAgents') },
        { label: 'Monitored services', values: this.capacityRow('maxServices') },
        { label: 'Metric retention', values: this.daysRow('metricRetentionDays') },
        { label: 'Log retention', values: this.daysRow('logRetentionDays') },
        { label: 'Audit log retention', values: this.daysRow('auditRetentionDays') },
      ],
    },
    {
      title: 'Incidents & alerting',
      rows: [
        { label: 'Incident tracking', values: this.featRow('incidents') },
        { label: 'Email alerts', values: this.featRow('emailAlerts') },
        { label: 'Slack / PagerDuty / webhooks', values: this.featRow('integrations') },
        { label: 'On-call schedules & escalation', values: this.featRow('onCall') },
      ],
    },
    {
      title: 'AI & automation',
      rows: [
        { label: 'AI root-cause analysis', values: this.featRow('aiRca') },
        { label: 'Auto-healing runbooks', values: this.featRow('autoHealing') },
        { label: 'Natural-language command', values: this.featRow('nlCommand') },
      ],
    },
    {
      title: 'Public status pages',
      rows: [
        { label: 'Public status pages', values: this.capacityRow('statusPages') },
        { label: 'Custom domain', values: this.featRow('customDomain') },
      ],
    },
    {
      title: 'Compliance & security',
      rows: [
        { label: 'CIS / NIST compliance scans', values: this.featRow('compliance') },
        { label: 'SSO / SAML / SCIM', values: this.featRow('sso') },
        { label: 'SOC 2 report', values: this.featRow('soc2') },
      ],
    },
    {
      title: 'Support',
      rows: [
        { label: 'Support level', values: this.supportRow() },
        { label: 'Dedicated success manager', values: this.featRow('dedicatedCsm') },
      ],
    },
  ];

  private capacityRow(key: 'maxAgents' | 'maxServices' | 'statusPages'): Record<PlanTier, string> {
    const out: Partial<Record<PlanTier, string>> = {};
    for (const t of PLAN_ORDER) out[t] = formatLimit(PLAN_CONFIG[t].limits[key]);
    return out as Record<PlanTier, string>;
  }
  private daysRow(key: 'metricRetentionDays' | 'logRetentionDays' | 'auditRetentionDays'): Record<PlanTier, string> {
    const out: Partial<Record<PlanTier, string>> = {};
    for (const t of PLAN_ORDER) {
      const d = PLAN_CONFIG[t].limits[key];
      if (d === 0) out[t] = '—';
      else if (d >= 365) out[t] = `${Math.round(d / 365)} year${d >= 730 ? 's' : ''}`;
      else if (d >= 30) out[t] = `${Math.round(d / 30)} month${d >= 60 ? 's' : ''}`;
      else out[t] = `${d} days`;
    }
    return out as Record<PlanTier, string>;
  }
  private featRow(key: keyof typeof PLAN_CONFIG.FREE.features): Record<PlanTier, boolean> {
    const out: Partial<Record<PlanTier, boolean>> = {};
    for (const t of PLAN_ORDER) out[t] = PLAN_CONFIG[t].features[key];
    return out as Record<PlanTier, boolean>;
  }
  private supportRow(): Record<PlanTier, string> {
    const map: Record<string, string> = { community: 'Community', standard: 'Standard', priority: 'Priority', '24x7': '24/7' };
    const out: Partial<Record<PlanTier, string>> = {};
    for (const t of PLAN_ORDER) out[t] = map[PLAN_CONFIG[t].support] ?? '—';
    return out as Record<PlanTier, string>;
  }

  isBoolValue(v: string | boolean): v is boolean { return typeof v === 'boolean'; }
}
