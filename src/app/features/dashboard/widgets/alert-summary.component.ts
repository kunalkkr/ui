import { Component, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { SeverityBadgeComponent } from '../../../shared/components/severity-badge/severity-badge.component';
import { RelativeTimePipe } from '../../../shared/pipes/relative-time.pipe';
import { AlertLog } from '../../../core/models';

@Component({
  selector: 'vy-alert-summary',
  standalone: true,
  imports: [MatCardModule, SeverityBadgeComponent, RelativeTimePipe],
  templateUrl: './alert-summary.component.html',
  styleUrl: './alert-summary.component.scss',
})
export class AlertSummaryComponent {
  alerts = input<AlertLog[]>([]);
}
