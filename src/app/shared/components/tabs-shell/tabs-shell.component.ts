import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

export interface TabItem {
  id: string;
  label: string;
  icon?: string;
  badge?: string | number;
  disabled?: boolean;
}

@Component({
  selector: 'vy-tabs-shell',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './tabs-shell.component.html',
  styleUrl: './tabs-shell.component.scss',
})
export class TabsShellComponent {
  readonly tabs = input<TabItem[]>([]);
  readonly selected = input<string>('');
  readonly selectedChange = output<string>();
}
