import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'vy-health-score-badge',
  standalone: true,
  template: `
    <span class="health-badge" [style.background-color]="bgColor()" [style.color]="textColor()">
      {{ score() }}
    </span>
  `,
  styles: [`
    .health-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 36px;
      height: 24px;
      padding: 0 6px;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 600;
    }
  `],
})
export class HealthScoreBadgeComponent {
  score = input.required<number>();

  bgColor = computed(() => {
    const s = this.score();
    if (s >= 80) return '#dcfce7';
    if (s >= 60) return '#fef9c3';
    if (s >= 40) return '#ffedd5';
    return '#fee2e2';
  });

  textColor = computed(() => {
    const s = this.score();
    if (s >= 80) return '#166534';
    if (s >= 60) return '#854d0e';
    if (s >= 40) return '#9a3412';
    return '#991b1b';
  });
}
