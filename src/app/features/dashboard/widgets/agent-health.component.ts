import { Component, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'vy-agent-health',
  standalone: true,
  imports: [MatCardModule, MatIconModule],
  templateUrl: './agent-health.component.html',
  styleUrl: './agent-health.component.scss',
})
export class AgentHealthComponent {
  total = input(0);
  online = input(0);

  get healthPercent(): number {
    const t = this.total();
    if (!t) return 0;
    return Math.round((this.online() / t) * 100);
  }
}
