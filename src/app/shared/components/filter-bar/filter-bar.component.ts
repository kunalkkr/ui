import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

export interface FilterChip {
  id: string;
  label: string;
  count?: number;
}

@Component({
  selector: 'vy-filter-bar',
  standalone: true,
  imports: [CommonModule, FormsModule, MatButtonModule, MatIconModule],
  templateUrl: './filter-bar.component.html',
  styleUrl: './filter-bar.component.scss',
})
export class FilterBarComponent {
  readonly search = input<string>('');
  readonly chips = input<FilterChip[]>([]);
  readonly selected = input<string>('all');
  readonly placeholder = input<string>('Search…');
  readonly showSearch = input<boolean>(true);

  readonly searchChange = output<string>();
  readonly selectedChange = output<string>();
}
