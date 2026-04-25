import { Component, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { timer, switchMap, takeWhile, catchError, of } from 'rxjs';
import { CloudService } from '../services/cloud.service';
import { BackfillStatus } from '../../../core/models';

@Component({
  selector: 'vy-backfill-progress',
  standalone: true,
  imports: [MatIconModule, MatProgressBarModule, MatTooltipModule],
  templateUrl: './backfill-progress.component.html',
  styleUrl: './backfill-progress.component.scss',
})
export class BackfillProgressComponent implements OnInit {
  private readonly cloudService = inject(CloudService);
  private readonly destroyRef = inject(DestroyRef);

  accountId = input.required<string>();

  status = signal<BackfillStatus | null>(null);
  loading = signal(true);
  private consecutiveErrors = 0;
  private static readonly MAX_ERRORS = 5;

  ngOnInit(): void {
    this.pollStatus();
  }

  private pollStatus(): void {
    timer(0, 10_000)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        switchMap(() =>
          this.cloudService.getBackfillStatus(this.accountId()).pipe(
            catchError(() => {
              this.consecutiveErrors++;
              this.loading.set(false);
              // After too many consecutive errors, treat as failed
              if (this.consecutiveErrors >= BackfillProgressComponent.MAX_ERRORS) {
                const failedStatus: BackfillStatus = {
                  jobId: '',
                  status: 'FAILED',
                  totalMonths: this.status()?.totalMonths ?? 0,
                  completedMonths: this.status()?.completedMonths ?? 0,
                  failedMonths: this.status()?.failedMonths ?? 0,
                  progressPercent: this.status()?.progressPercent ?? 0,
                  errorMessage: 'Unable to fetch sync status',
                  startedAt: null,
                  completedAt: null,
                };
                return of(failedStatus);
              }
              // Return null to skip this tick but keep polling
              return of(null);
            }),
          ),
        ),
        // Filter out null (skipped error ticks)
        takeWhile((s) => {
          if (s === null) return true; // keep polling on transient errors
          return s.status === 'PENDING' || s.status === 'IN_PROGRESS';
        }, true),
      )
      .subscribe({
        next: (s) => {
          if (s === null) return; // skip error ticks
          this.consecutiveErrors = 0; // reset on success
          this.status.set(s);
          this.loading.set(false);
        },
      });
  }

  get tooltipText(): string {
    const s = this.status();
    if (!s) return '';
    if (s.status === 'PENDING') return 'Sync queued — waiting to start';
    if (s.status === 'IN_PROGRESS')
      return `Syncing: ${s.completedMonths}/${s.totalMonths} months (${s.progressPercent}%)`;
    if (s.status === 'COMPLETED')
      return `Sync complete — ${s.totalMonths} months imported`;
    if (s.status === 'FAILED')
      return s.errorMessage || `Sync failed — ${s.failedMonths} month(s) had errors`;
    return '';
  }
}
