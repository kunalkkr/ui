import { Component, input } from '@angular/core';

@Component({
  selector: 'vy-loading-skeleton',
  standalone: true,
  templateUrl: './loading-skeleton.component.html',
  styleUrl: './loading-skeleton.component.scss',
})
export class LoadingSkeletonComponent {
  variant = input<'card' | 'table' | 'line'>('line');
  count = input(4);

  rows() {
    return Array.from({ length: this.count() }, (_, i) => i);
  }
}
