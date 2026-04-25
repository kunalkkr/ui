import { Component, input } from '@angular/core';

/**
 * Unified section primitive for every tab under the agent detail view.
 *
 * Replaces the ad-hoc .table-container / .ct__card / .section-title patterns
 * that each tab reinvented. Every tab section now follows the same layout:
 *
 *   <vy-agent-section title="..." subtitle="..." [flush]="true|false">
 *     <ng-container actions> ... </ng-container>
 *     body content
 *   </vy-agent-section>
 *
 * - flush=true removes body padding (use when the body is a table and you
 *   want the table's own gutters to take over)
 * - actions slot sits on the right of the header
 */
@Component({
  selector: 'vy-agent-section',
  standalone: true,
  template: `
    <section class="vy-as" [class.vy-as--flush]="flush()">
      <header class="vy-as__head">
        <div class="vy-as__head-left">
          <h3 class="vy-as__title">{{ title() }}</h3>
          @if (subtitle()) { <p class="vy-as__sub">{{ subtitle() }}</p> }
        </div>
        <div class="vy-as__head-right">
          <ng-content select="[actions]"></ng-content>
        </div>
      </header>
      <div class="vy-as__body">
        <ng-content></ng-content>
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .vy-as {
      background: var(--vy-bg-surface);
      border: 1px solid var(--vy-border);
      border-radius: 12px;
      overflow: hidden;
    }
    .vy-as__head {
      padding: 12px 16px;
      border-bottom: 1px solid var(--vy-border);
      display: flex; justify-content: space-between; align-items: center;
      gap: 12px; flex-wrap: wrap;
    }
    .vy-as__head-left { min-width: 0; flex: 1 1 auto; }
    .vy-as__title {
      margin: 0;
      font-size: 13px; font-weight: 700;
      text-transform: uppercase; letter-spacing: 0.05em;
      color: var(--vy-text-secondary);
    }
    .vy-as__sub {
      margin: 3px 0 0;
      font-size: 11px; color: var(--vy-text-muted);
      line-height: 1.4;
    }
    .vy-as__head-right { display: flex; gap: 6px; align-items: center; flex-shrink: 0; flex-wrap: wrap; }
    .vy-as__body { padding: 16px; }
    .vy-as--flush .vy-as__body { padding: 0; }
  `],
})
export class AgentSectionComponent {
  title = input.required<string>();
  subtitle = input<string>('');
  flush = input<boolean>(false);
}
