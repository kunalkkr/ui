import { Component, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'vy-kpi-card',
  standalone: true,
  imports: [MatCardModule, MatIconModule],
  templateUrl: './kpi-card.component.html',
  styleUrl: './kpi-card.component.scss',
})
export class KpiCardComponent {
  icon = input.required<string>();
  value = input.required<string | number>();
  label = input.required<string>();
  color = input<string>('var(--vy-primary)');
  trend = input<number | null>(null);
}
