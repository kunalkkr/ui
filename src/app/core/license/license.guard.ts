import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { LicenseStore } from './license.store';

/**
 * Soft gate for monitoring & agent routes.
 *
 * We never block navigation — we let the user land on the route so deep-links work,
 * but if the license doesn't unlock this feature the route's component reads the
 * LicenseStore itself and shows <vy-license-lock-view> in place of the feature.
 *
 * This guard's only job is to ensure the LicenseStore has attempted at least one load
 * before gated components render.
 */
export const licenseBootstrapGuard: CanActivateFn = () => {
  const store = inject(LicenseStore);
  if (store.lastLoadedAt() == null && !store.loading()) {
    store.load();
  }
  return true;
};

/**
 * Harder gate: if the user explicitly tries to deep-link into a route that's locked
 * AND they don't have read-only access, send them to /plans instead. Used sparingly.
 */
export const licenseStrictGuard: CanActivateFn = () => {
  const store = inject(LicenseStore);
  const router = inject(Router);
  if (!store.monitoringUnlocked() && !store.monitoringReadOnly()) {
    router.navigate(['/plans']);
    return false;
  }
  return true;
};
