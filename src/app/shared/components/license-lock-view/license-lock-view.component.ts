import { Component, computed, inject, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { LicenseStore } from '../../../core/license/license.store';
import { PLAN_CONFIG, PlanFeatureKey, PlanTier, minTierForFeature } from '../../../core/models/plan.model';

/**
 * Shown in place of a paid feature when the tenant's license doesn't unlock it.
 *
 * Takes either a `featureName` (for generic copy) or a `featureKey` so it can
 * compute the minimum tier that unlocks the feature and frame the upgrade CTA
 * concretely ("Upgrade to Growth to unlock on-call schedules").
 */
@Component({
  selector: 'vy-license-lock-view',
  standalone: true,
  imports: [CommonModule, RouterLink, MatButtonModule, MatIconModule],
  templateUrl: './license-lock-view.component.html',
  styleUrl: './license-lock-view.component.scss',
})
export class LicenseLockViewComponent {
  private readonly licenseStore = inject(LicenseStore);

  /** Human name of the locked feature, e.g. "Monitoring" or "On-call". */
  readonly featureName = input<string>('Monitoring');

  /** Optional plan-feature key so the component can resolve the minimum tier. */
  readonly featureKey = input<PlanFeatureKey | null>(null);

  /** Icon shown on the lock card. */
  readonly icon = input<string>('lock');

  readonly currentTier = computed(() => this.licenseStore.tier());
  readonly currentTierLabel = computed(() => this.licenseStore.tierConfig().label);

  /** Minimum tier that unlocks this feature (Growth by default for monitoring-flavoured features). */
  readonly requiredTier = computed<PlanTier>(() => {
    const k = this.featureKey();
    if (k) return minTierForFeature(k) ?? 'GROWTH';
    return 'GROWTH';
  });
  readonly requiredTierLabel = computed(() => PLAN_CONFIG[this.requiredTier()].label);
  readonly requiredTierHighlights = computed(() => PLAN_CONFIG[this.requiredTier()].highlights);

  readonly isExpired = computed(() => this.licenseStore.isExpired());
  readonly isRevoked = computed(() => this.licenseStore.isRevoked());

  readonly title = computed(() => {
    if (this.isExpired()) return 'License expired — renew to resume';
    if (this.isRevoked()) return 'Access revoked';
    return `Unlock ${this.featureName()}`;
  });

  readonly subtitle = computed(() => {
    if (this.isExpired()) return 'Your data is preserved but monitoring is read-only until the license is renewed.';
    if (this.isRevoked()) return 'Contact support to discuss restoration — your data is preserved.';
    return `${this.featureName()} is available on the ${this.requiredTierLabel()} plan and above. Start a 14-day trial — no credit card needed.`;
  });
}
