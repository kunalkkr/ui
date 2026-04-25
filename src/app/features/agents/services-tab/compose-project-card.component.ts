import { Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

import { ComposeProjectSummary } from '../../../core/models';

/**
 * Phase 11 Session 16 — one card per Docker Compose project.
 *
 * Shows a stacked health bar across all member services and a member
 * list. "Restart whole project" is spec'd but deferred — a later
 * session will wire the bulk DockerRestart primitive end-to-end.
 */
@Component({
  selector: 'vy-compose-project-card',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <section class="card">
      <header>
        <mat-icon>layers</mat-icon>
        <div class="titles">
          <h3>{{ project().projectName }}</h3>
          <p class="dim">{{ project().serviceCount }} services</p>
        </div>
        <span class="overall" [class]="overallClass()">
          {{ overallState() }}
        </span>
      </header>

      <div class="bar">
        @for (seg of segments(); track seg.state) {
          <span
            class="seg"
            [class]="'seg-' + seg.state"
            [style.flex-grow]="seg.count"
            [title]="seg.count + ' ' + seg.state"></span>
        }
      </div>

      <ul class="list">
        @for (s of project().services; track s.oid) {
          <li>
            <span class="svc-state" [class]="'svc-' + s.state">{{ s.state }}</span>
            <strong>{{ s.composeService ?? s.name }}</strong>
            @if (s.dockerImage) { <span class="dim">{{ s.dockerImage }}</span> }
          </li>
        }
      </ul>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .card {
      border: 1px solid var(--vy-border, #e5e7eb);
      border-radius: 6px;
      padding: 16px;
      background: var(--vy-surface, #fff);
    }
    header { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
    header .titles { flex: 1; }
    header h3 { margin: 0; font-size: 15px; font-weight: 600; }
    .dim { color: var(--vy-text-muted); font-size: 11px; }
    .overall {
      padding: 2px 8px;
      border-radius: 10px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.3px;
    }
    .overall.UP { background: #dcfce7; color: #166534; }
    .overall.DOWN { background: #fee2e2; color: #991b1b; }
    .overall.DEGRADED { background: #fef3c7; color: #92400e; }
    .overall.UNKNOWN { background: #f3f4f6; color: #6b7280; }
    .bar {
      display: flex;
      height: 6px;
      border-radius: 3px;
      overflow: hidden;
      margin-bottom: 12px;
    }
    .seg { display: block; min-width: 4px; }
    .seg-UP { background: #22c55e; }
    .seg-DOWN { background: #ef4444; }
    .seg-DEGRADED { background: #f59e0b; }
    .seg-UNKNOWN { background: #9ca3af; }
    .list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 4px; }
    .list li { display: flex; align-items: center; gap: 8px; font-size: 12px; }
    .svc-state {
      padding: 1px 6px;
      border-radius: 3px;
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      min-width: 40px;
      text-align: center;
    }
    .svc-UP { background: #dcfce7; color: #166534; }
    .svc-DOWN { background: #fee2e2; color: #991b1b; }
    .svc-DEGRADED { background: #fef3c7; color: #92400e; }
    .svc-UNKNOWN { background: #f3f4f6; color: #6b7280; }
  `],
})
export class ComposeProjectCardComponent {
  readonly project = input.required<ComposeProjectSummary>();

  readonly overallState = computed(() => {
    const p = this.project();
    if (p.downCount > 0) return 'DOWN';
    if (p.degradedCount > 0) return 'DEGRADED';
    if (p.upCount === p.serviceCount) return 'UP';
    return 'UNKNOWN';
  });

  readonly overallClass = computed(() => this.overallState());

  readonly segments = computed(() => {
    const p = this.project();
    return [
      { state: 'UP', count: p.upCount },
      { state: 'DEGRADED', count: p.degradedCount },
      { state: 'DOWN', count: p.downCount },
      { state: 'UNKNOWN', count: p.unknownCount },
    ].filter((s) => s.count > 0);
  });
}
