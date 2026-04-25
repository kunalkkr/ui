import { computed, inject } from '@angular/core';
import { signalStore, withState, withComputed, withMethods, patchState } from '@ngrx/signals';
import { AgentsService } from '../../features/agents/services/agents.service';
import { LicenseResponse } from '../models/agent.model';
import {
  PLAN_CONFIG,
  PLAN_ORDER,
  PlanTier,
  PlanTierConfig,
  PlanFeatureKey,
  resolveTier,
  tierHasFeature,
  nextTier,
  minTierForFeature,
} from '../models/plan.model';

interface LicenseState {
  license: LicenseResponse | null;
  loading: boolean;
  error: string | null;
  lastLoadedAt: number | null;
}

const initialState: LicenseState = {
  license: null,
  loading: false,
  error: null,
  lastLoadedAt: null,
};

/**
 * Central source of truth for this tenant's license.
 *
 * Pricing model: plans are sold on monitoring-platform VALUE (features +
 * capacity), not on cloud-bill discount. Referral discounts are a separate
 * system applied to cloud invoices regardless of plan tier.
 *
 * Bootstrap once on app init, refresh after mutations (activate, seat release,
 * renewal).
 */
export const LicenseStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ license }) => ({
    // Raw status from backend: 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'SUSPENDED' | 'SUPERSEDED' | null
    status: computed(() => license()?.status ?? null),
    tier: computed<PlanTier>(() => resolveTier(license()?.plan)),
    tierConfig: computed<PlanTierConfig>(() => PLAN_CONFIG[resolveTier(license()?.plan)]),

    hasLicense: computed(() => !!license()),
    isActive: computed(() => license()?.status === 'ACTIVE'),
    isExpired: computed(() => license()?.status === 'EXPIRED'),
    isRevoked: computed(() => license()?.status === 'REVOKED'),
    isSuspended: computed(() => license()?.status === 'SUSPENDED'),

    daysUntilExpiry: computed(() => license()?.daysUntilExpiry ?? null),
    nearExpiry: computed(() => {
      const d = license()?.daysUntilExpiry;
      return license()?.status === 'ACTIVE' && d != null && d >= 0 && d < 30;
    }),

    /** Seat / agent usage, driven by the backend's usedSeats/maxSeats fields. */
    usedSeats: computed(() => license()?.usedSeats ?? 0),
    maxSeats: computed(() => license()?.maxSeats ?? 0),
    availableSeats: computed(() => license()?.availableSeats ?? 0),
    seatRatio: computed(() => {
      const max = license()?.maxSeats ?? 0;
      if (max === 0) return 0;
      return (license()?.usedSeats ?? 0) / max;
    }),
    nearCap: computed(() => {
      const max = license()?.maxSeats ?? 0;
      if (max === 0) return false;
      const used = license()?.usedSeats ?? 0;
      return license()?.status === 'ACTIVE' && used / max >= 0.85 && used / max < 1;
    }),
    atCap: computed(() => {
      const max = license()?.maxSeats ?? 0;
      if (max === 0) return false;
      return license()?.status === 'ACTIVE' && (license()?.usedSeats ?? 0) >= max;
    }),

    /** True when the tenant has access to monitoring/agent features. */
    monitoringUnlocked: computed(() => license()?.status === 'ACTIVE'),
    /** EXPIRED shows read-only monitoring — don't full-lock. */
    monitoringReadOnly: computed(() => license()?.status === 'EXPIRED'),

    /** Suggested next upgrade tier (one step above current). */
    suggestedUpgrade: computed<PlanTier | null>(() => nextTier(resolveTier(license()?.plan))),
  })),
  withMethods((store) => {
    const agentsService = inject(AgentsService);
    return {
      load(): void {
        patchState(store, { loading: true, error: null });
        agentsService.getLicense().subscribe({
          next: (lic) => patchState(store, { license: lic, loading: false, lastLoadedAt: Date.now() }),
          error: () => patchState(store, { license: null, loading: false, lastLoadedAt: Date.now() }),
        });
      },
      clear(): void { patchState(store, initialState); },
      /** After activate / seat release / renewal — re-fetch. */
      refresh(): void { this.load(); },
      /** Does the current tier unlock the given feature? */
      canUseFeature(key: PlanFeatureKey): boolean {
        return tierHasFeature(resolveTier(store.license()?.plan), key);
      },
      /**
       * Lowest tier that unlocks the given feature. Used by the license-lock
       * view to render "Upgrade to {tier} to unlock {feature}".
       */
      minTierFor(key: PlanFeatureKey): PlanTier | null {
        return minTierForFeature(key);
      },
    };
  }),
);

export { PLAN_CONFIG, PLAN_ORDER };
