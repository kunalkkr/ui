import { Component, input, computed } from '@angular/core';

@Component({
  selector: 'vy-severity-badge',
  standalone: true,
  templateUrl: './severity-badge.component.html',
  styleUrl: './severity-badge.component.scss',
})
export class SeverityBadgeComponent {
  severity = input.required<string>();

  private readonly colorMap: Record<string, string> = {
    CRITICAL: 'var(--vy-error)',
    URGENT: 'var(--vy-error)',
    HIGH: '#f97316',
    WARNING: '#f97316',
    MEDIUM: 'var(--vy-warning)',
    LOW: 'var(--vy-secondary)',
    INFO: 'var(--vy-text-secondary)',
  };

  badgeColor = computed(() => this.colorMap[this.severity()] || 'var(--vy-text-secondary)');
}
