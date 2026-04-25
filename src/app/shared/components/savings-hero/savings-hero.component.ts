import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { LicenseStore } from '../../../core/license/license.store';
import { PLAN_CONFIG, formatLimit } from '../../../core/models/plan.model';

/**
 * Plan snapshot hero — shown on Dashboard and the My Plan page.
 *
 * Replaces the old discount-math widget. Pricing is now feature-first,
 * so this component tells the tenant:
 *   - which tier they're on
 *   - how much of their capacity is already in use (agent seats)
 *   - what the next tier unlocks (if any)
 *
 * No cloud spend, no discount math. The referral discount (if any) is
 * shown on the Invoices page as it applies to cloud invoices, not the
 * monitoring plan.
 *
 * (Selector name preserved for backwards compatibility with existing
 * templates that embed `<vy-savings-hero>`.)
 */
@Component({
  selector: 'vy-savings-hero',
  standalone: true,
  imports: [CommonModule, RouterLink, MatButtonModule, MatIconModule],
  templateUrl: './savings-hero.component.html',
  styleUrl: './savings-hero.component.scss',
})
export class SavingsHeroComponent {
  private readonly licenseStore = inject(LicenseStore);

  readonly tier = computed(() => this.licenseStore.tier());
  readonly tierConfig = computed(() => this.licenseStore.tierConfig());
  readonly tierLabel = computed(() => this.licenseStore.tierConfig().label);
  readonly tierIcon = computed(() => this.licenseStore.tierConfig().icon);
  readonly tierTagline = computed(() => this.licenseStore.tierConfig().tagline);
  readonly isFree = computed(() => this.licenseStore.tier() === 'FREE');
  readonly isEnterprise = computed(() => this.licenseStore.tier() === 'ENTERPRISE');

  /** Agent seat usage driven by the backend license response. */
  readonly usedSeats = computed(() => this.licenseStore.usedSeats());
  readonly maxSeats = computed(() => this.licenseStore.maxSeats());
  readonly seatPct = computed(() => {
    const max = this.maxSeats();
    if (!max) return 0;
    return Math.min(100, Math.round((this.usedSeats() / max) * 100));
  });
  readonly seatTone = computed<'ok' | 'warn' | 'danger'>(() => {
    const pct = this.seatPct();
    if (pct >= 100) return 'danger';
    if (pct >= 85) return 'warn';
    return 'ok';
  });

  /** Retention shown as plain English. */
  readonly metricRetentionLabel = computed(() => {
    const d = this.tierConfig().limits.metricRetentionDays;
    if (d >= 365) return `${Math.round(d / 365)}-year`;
    if (d >= 30) return `${Math.round(d / 30)}-month`;
    return `${d}-day`;
  });

  /** Suggested next upgrade tier's top 3 features as bullets. */
  readonly suggestedUpgrade = computed(() => this.licenseStore.suggestedUpgrade());
  readonly nextTierConfig = computed(() => {
    const next = this.suggestedUpgrade();
    return next ? PLAN_CONFIG[next] : null;
  });
  readonly nextTierBullets = computed<string[]>(() => {
    const curr = this.tierConfig();
    const next = this.nextTierConfig();
    if (!next) return [];
    const bullets: string[] = [];
    if (next.limits.maxAgents !== curr.limits.maxAgents) {
      bullets.push(`${formatLimit(next.limits.maxAgents)} agents (vs ${formatLimit(curr.limits.maxAgents)})`);
    }
    if (next.limits.metricRetentionDays > curr.limits.metricRetentionDays) {
      const days = next.limits.metricRetentionDays;
      bullets.push(days >= 365 ? `${Math.round(days / 365)}-year retention` : `${days}-day retention`);
    }
    if (next.features.onCall && !curr.features.onCall) bullets.push('On-call & escalation');
    if (next.features.aiRca && !curr.features.aiRca) bullets.push('AI root-cause analysis');
    if (next.features.autoHealing && !curr.features.autoHealing) bullets.push('Auto-healing runbooks');
    if (next.features.integrations && !curr.features.integrations) bullets.push('Slack / PagerDuty');
    if (next.features.sso && !curr.features.sso) bullets.push('SSO / SAML / SCIM');
    return bullets.slice(0, 3);
  });
}
