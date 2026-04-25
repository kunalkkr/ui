import { Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'vy-gauge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './gauge.component.html',
  styleUrl: './gauge.component.scss',
})
export class GaugeComponent {
  readonly value = input<number>(0);
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly label = input<string>('');
  readonly displayText = input<string>('');
  readonly color = input<'auto' | 'ok' | 'warn' | 'danger' | 'primary'>('auto');

  private readonly CIRC = 2 * Math.PI * 50;
  readonly dashArray = computed(() => {
    const v = Math.max(0, Math.min(1, this.value()));
    return `${(v * this.CIRC).toFixed(1)} ${this.CIRC.toFixed(1)}`;
  });

  readonly strokeColor = computed(() => {
    const c = this.color();
    if (c === 'ok') return 'var(--vy-success)';
    if (c === 'warn') return 'var(--vy-warning)';
    if (c === 'danger') return 'var(--vy-error)';
    if (c === 'primary') return 'var(--vy-primary)';
    const v = this.value();
    if (v >= 0.85) return 'var(--vy-error)';
    if (v >= 0.6) return 'var(--vy-warning)';
    return 'var(--vy-success)';
  });

  readonly display = computed(() => {
    if (this.displayText()) return this.displayText();
    return `${Math.round(this.value() * 100)}%`;
  });
}
