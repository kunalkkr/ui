import { Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';

import { MonitoredService } from '../../../core/models';

type BandKey = 'none' | 'expired' | 'critical' | 'warning' | 'ok';

interface Band {
  label: string;
  background: string;
  color: string;
  tooltip: string;
}

/**
 * Phase 11 Session 6 — colour-coded "days remaining" cert pill for the
 * Services tab. Reads the four TLS fields off a {@link MonitoredService}
 * row and picks a band:
 *
 *   ok        ≥ 30 d  (green)
 *   warning   < 30 d  (amber)
 *   critical  < 7 d   (red)
 *   expired   ≤ 0 d   (dark red)
 *   none      cert fields missing — renders a muted dash
 */
@Component({
  selector: 'vy-cert-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span
      class="pill"
      [style.background]="band().background"
      [style.color]="band().color"
      [title]="band().tooltip">
      {{ band().label }}
    </span>
  `,
  styles: [`
    .pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 10px;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.3px;
      line-height: 1.5;
    }
  `],
})
export class CertBadgeComponent {
  readonly service = input.required<MonitoredService>();

  readonly band = computed<Band>(() => {
    const svc = this.service();
    const expiresAt = svc.tlsCertExpiresAt ? new Date(svc.tlsCertExpiresAt) : null;
    if (!expiresAt) {
      return {
        label: '—',
        background: 'var(--vy-surface-muted, #f3f4f6)',
        color: 'var(--vy-text-muted, #6b7280)',
        tooltip: 'No TLS cert observed',
      };
    }
    const daysRemaining = Math.floor(
      (expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24),
    );

    const key = this.classify(daysRemaining);
    switch (key) {
      case 'expired':
        return {
          label: 'EXPIRED',
          background: '#7f1d1d',
          color: '#fff',
          tooltip: `Certificate expired on ${expiresAt.toLocaleDateString()}`,
        };
      case 'critical':
        return {
          label: `${daysRemaining} d`,
          background: '#fee2e2',
          color: '#991b1b',
          tooltip: `Cert expires in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}`,
        };
      case 'warning':
        return {
          label: `${daysRemaining} d`,
          background: '#fef3c7',
          color: '#92400e',
          tooltip: `Cert expires in ${daysRemaining} days`,
        };
      case 'ok':
        return {
          label: `${daysRemaining} d`,
          background: '#dcfce7',
          color: '#166534',
          tooltip:
            (svc.tlsCertIssuer ? `Issued by ${svc.tlsCertIssuer}. ` : '') +
            `Expires on ${expiresAt.toLocaleDateString()}.`,
        };
      case 'none':
      default:
        return {
          label: '—',
          background: 'var(--vy-surface-muted, #f3f4f6)',
          color: 'var(--vy-text-muted, #6b7280)',
          tooltip: 'No TLS cert observed',
        };
    }
  });

  private classify(daysRemaining: number): BandKey {
    if (daysRemaining <= 0) return 'expired';
    if (daysRemaining < 7) return 'critical';
    if (daysRemaining < 30) return 'warning';
    return 'ok';
  }
}
