import { Component, input, computed } from '@angular/core';

@Component({
  selector: 'vy-status-badge',
  standalone: true,
  templateUrl: './status-badge.component.html',
  styleUrl: './status-badge.component.scss',
})
export class StatusBadgeComponent {
  status = input.required<string>();

  private readonly colorMap: Record<string, string> = {
    CONNECTED: 'var(--vy-success)',
    ONLINE: 'var(--vy-success)',
    ACTIVE: 'var(--vy-success)',
    SYNCING: 'var(--vy-warning)',
    PENDING: 'var(--vy-warning)',
    GENERATING: 'var(--vy-warning)',
    SUSPENDED: 'var(--vy-warning)',
    DEGRADED: 'var(--vy-warning)',
    UNRESPONSIVE: 'var(--vy-orange)',
    DISCONNECTED: 'var(--vy-text-muted)',
    OFFLINE: 'var(--vy-text-muted)',
    EXPIRED: 'var(--vy-text-muted)',
    SUPERSEDED: 'var(--vy-text-muted)',
    ERROR: 'var(--vy-error)',
    FAILED: 'var(--vy-error)',
    REVOKED: 'var(--vy-error)',
    COMPLETED: 'var(--vy-success)',
    ACKNOWLEDGED: 'var(--vy-info)',
    SENT: 'var(--vy-info)',

    // Phase 11 Session 3 — service-uptime monitor states
    UP: 'var(--vy-success)',
    DOWN: 'var(--vy-error)',
    UNKNOWN: 'var(--vy-text-muted)',
  };

  badgeColor = computed(() => this.colorMap[this.status()] || 'var(--vy-text-secondary)');
}
