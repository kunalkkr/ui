import { Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';

import { AgentRuntimeMode } from '../../../core/models';

interface Band {
  label: string;
  background: string;
  color: string;
}

/**
 * Phase 11 Session 13 — reusable runtime-mode pill for the agents
 * list + detail header. Five colour bands mirror the Mode enum on
 * the agent side; unknown/null renders as a muted dash.
 */
@Component({
  selector: 'vy-runtime-pill',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span
      class="pill"
      [style.background]="band().background"
      [style.color]="band().color"
      [title]="tooltip()">
      {{ band().label }}
    </span>
  `,
  styles: [`
    .pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 10px;
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.4px;
      text-transform: uppercase;
      line-height: 1.5;
    }
  `],
})
export class RuntimePillComponent {
  readonly mode = input<AgentRuntimeMode | null | undefined>(null);
  readonly reasons = input<string[] | null | undefined>(null);

  readonly band = computed<Band>(() => {
    switch (this.mode()) {
      case 'VM':
        return { label: 'VM', background: '#e0e7ff', color: '#3730a3' };
      case 'DOCKER':
        return { label: 'Docker', background: '#dbeafe', color: '#1e40af' };
      case 'K8S_NODE':
        return { label: 'K8s Node', background: '#ddd6fe', color: '#5b21b6' };
      case 'K8S_CLUSTER':
        return { label: 'K8s Cluster', background: '#e9d5ff', color: '#6b21a8' };
      case 'ECS_TASK':
        return { label: 'ECS', background: '#fed7aa', color: '#9a3412' };
      case 'LAMBDA':
        return { label: 'Lambda', background: '#fde68a', color: '#78350f' };
      default:
        return {
          label: '—',
          background: 'var(--vy-surface-muted, #f3f4f6)',
          color: 'var(--vy-text-muted, #6b7280)',
        };
    }
  });

  readonly tooltip = computed(() => {
    const reasons = this.reasons();
    if (!reasons || reasons.length === 0) return '';
    return 'Detection reasons:\n' + reasons.map((r) => '• ' + r).join('\n');
  });
}
