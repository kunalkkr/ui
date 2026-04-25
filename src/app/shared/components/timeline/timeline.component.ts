import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

export type TimelineDotTone = 'ok' | 'warn' | 'danger' | 'info' | 'primary' | 'muted';

export interface TimelineEntry {
  id?: string;
  time: string;
  tone: TimelineDotTone;
  title: string;
  body?: string;
  icon?: string;
  actor?: string;
  pulse?: boolean;
}

@Component({
  selector: 'vy-timeline',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './timeline.component.html',
  styleUrl: './timeline.component.scss',
})
export class TimelineComponent {
  readonly entries = input<TimelineEntry[]>([]);
}
