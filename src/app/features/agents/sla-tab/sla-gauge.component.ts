import { Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Phase 11 Session 7 — SVG doughnut gauge that visualises SLA budget
 * remaining. Four colour bands track the backend {@code SlaAlertBucket}
 * enum:
 *
 *   NONE         — green  (> 20%)
 *   LOW_20       — amber  (≤ 20%)
 *   CRITICAL_10  — red    (≤ 10%)
 *   BREACHED     — dark red (≤ 0%)
 *
 * The gauge is pure CSS/SVG — no chart library dependency. Accepts
 * the fraction as 0..1 and renders both the arc and the percent
 * label underneath.
 */
@Component({
  selector: 'vy-sla-gauge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="gauge">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <!-- Track -->
        <circle
          class="track"
          cx="60" cy="60" r="50"
          fill="none"
          stroke="var(--vy-surface-muted, #f3f4f6)"
          stroke-width="12" />
        <!-- Arc -->
        <circle
          class="arc"
          cx="60" cy="60" r="50"
          fill="none"
          [attr.stroke]="band().color"
          stroke-width="12"
          stroke-linecap="round"
          [attr.stroke-dasharray]="circumference"
          [attr.stroke-dashoffset]="dashOffset()"
          transform="rotate(-90 60 60)" />
      </svg>
      <div class="label">
        <span class="percent" [style.color]="band().color">
          {{ percentLabel() }}
        </span>
        <span class="bucket">{{ band().label }}</span>
      </div>
    </div>
  `,
  styles: [`
    :host { display: inline-block; }
    .gauge {
      position: relative;
      width: 120px;
      height: 120px;
    }
    svg {
      width: 100%;
      height: 100%;
    }
    .arc {
      transition: stroke-dashoffset 0.6s ease, stroke 0.2s ease;
    }
    .label {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      pointer-events: none;
    }
    .percent {
      font-size: 22px;
      font-weight: 700;
      line-height: 1;
    }
    .bucket {
      margin-top: 4px;
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--vy-text-muted, #6b7280);
    }
  `],
})
export class SlaGaugeComponent {
  /**
   * Fraction of budget remaining (0..1). Values outside the range
   * are clamped when calculating the arc offset, but the bucket
   * decision still honours negative values (which mean "breached").
   */
  readonly fraction = input<number>(1);

  readonly circumference = 2 * Math.PI * 50;

  readonly band = computed(() => {
    const f = this.fraction();
    if (f <= 0) {
      return { label: 'Breached', color: '#7f1d1d' };
    }
    if (f <= 0.10) {
      return { label: 'Critical', color: '#dc2626' };
    }
    if (f <= 0.20) {
      return { label: 'Low', color: '#f59e0b' };
    }
    return { label: 'Healthy', color: '#22c55e' };
  });

  readonly percentLabel = computed(() => {
    const f = this.fraction();
    const pct = Math.round(Math.max(f, 0) * 100);
    return `${pct}%`;
  });

  readonly dashOffset = computed(() => {
    const f = Math.max(0, Math.min(1, this.fraction()));
    return this.circumference * (1 - f);
  });
}
