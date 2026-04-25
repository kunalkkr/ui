import { Component, input } from '@angular/core';

@Component({
  selector: 'vy-page-header',
  standalone: true,
  templateUrl: './page-header.component.html',
  styleUrl: './page-header.component.scss',
})
export class PageHeaderComponent {
  title = input.required<string>();
  subtitle = input<string>();
}
