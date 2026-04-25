import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatMenuModule } from '@angular/material/menu';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';

import { AlertSuppressionService } from '../../../core/services/alert-suppression.service';

/**
 * Phase 11 Session 5 — quick-snooze dropdown for a service row.
 *
 * Creates a SERVICE-scoped suppression for the given (agentId, serviceId)
 * pair with a preset duration (1h / 4h / 24h / until 9am tomorrow). The
 * parent can listen to {@link snoozed} to refresh its banner after a
 * successful snooze.
 */
@Component({
  selector: 'vy-snooze-menu',
  standalone: true,
  imports: [CommonModule, MatMenuModule, MatIconModule, MatButtonModule],
  template: `
    <button
      mat-icon-button
      [matMenuTriggerFor]="menu"
      matTooltip="Snooze alerts">
      <mat-icon>notifications_paused</mat-icon>
    </button>
    <mat-menu #menu="matMenu">
      <button mat-menu-item (click)="snooze(60)">1 hour</button>
      <button mat-menu-item (click)="snooze(60 * 4)">4 hours</button>
      <button mat-menu-item (click)="snooze(60 * 24)">24 hours</button>
      <button mat-menu-item (click)="snoozeUntilTomorrow9am()">Until tomorrow 9 am</button>
    </mat-menu>
  `,
})
export class SnoozeMenuComponent {
  @Input({ required: true }) agentId!: string;
  @Input({ required: true }) serviceId!: string;
  @Output() snoozed = new EventEmitter<void>();

  private readonly api = inject(AlertSuppressionService);
  private readonly snackBar = inject(MatSnackBar);

  snooze(durationMinutes: number): void {
    const now = new Date();
    const end = new Date(now.getTime() + durationMinutes * 60 * 1000);
    this.create(now, end);
  }

  snoozeUntilTomorrow9am(): void {
    const now = new Date();
    const end = new Date(now);
    end.setDate(end.getDate() + 1);
    end.setHours(9, 0, 0, 0);
    this.create(now, end);
  }

  private create(start: Date, end: Date): void {
    this.api
      .create({
        scope: 'SERVICE',
        agentId: this.agentId,
        serviceId: this.serviceId,
        reason: 'SNOOZE',
        startsAt: start.toISOString(),
        endsAt: end.toISOString(),
      })
      .subscribe({
        next: () => {
          this.snackBar.open('Alerts snoozed', 'OK', { duration: 3000 });
          this.snoozed.emit();
        },
        error: (e) =>
          this.snackBar.open(
            e?.error?.message ?? 'Failed to snooze',
            'Dismiss',
            { duration: 5000 },
          ),
      });
  }
}
