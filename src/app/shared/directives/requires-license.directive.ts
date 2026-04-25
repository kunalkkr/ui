import { Directive, effect, inject, input, TemplateRef, ViewContainerRef } from '@angular/core';
import { LicenseStore } from '../../core/license/license.store';
import { PLAN_CONFIG, PLAN_ORDER, PlanTier } from '../../core/models/plan.model';

/**
 * `*vyRequiresLicense="'STARTER'"` — renders the template only when the tenant's
 * current plan tier is >= the required tier. In Free, the element is hidden.
 *
 * Useful for inline gating — "Add service", "Run command", "Publish postmortem" etc.
 */
@Directive({
  selector: '[vyRequiresLicense]',
  standalone: true,
})
export class RequiresLicenseDirective {
  private readonly tpl = inject(TemplateRef<unknown>);
  private readonly vcr = inject(ViewContainerRef);
  private readonly licenseStore = inject(LicenseStore);

  readonly vyRequiresLicense = input.required<PlanTier>();

  constructor() {
    effect(() => {
      const required = this.vyRequiresLicense();
      const current = this.licenseStore.tier();
      const unlocked = this.licenseStore.monitoringUnlocked();
      const allowed = unlocked && PLAN_ORDER.indexOf(current) >= PLAN_ORDER.indexOf(required);
      this.vcr.clear();
      if (allowed) this.vcr.createEmbeddedView(this.tpl);
    });
  }
}
