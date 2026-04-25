import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CloudService } from '../services/cloud.service';
import { ToastService } from '../../../core/services/toast.service';

export interface BackfillDialogData {
  accountId: string;
  accountName: string;
  providerName: string;
}

interface BackfillOption {
  value: number;
  label: string;
  description: string;
  icon: string;
  recommended?: boolean;
}

@Component({
  selector: 'vy-backfill-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './backfill-dialog.component.html',
  styleUrl: './backfill-dialog.component.scss',
})
export class BackfillDialogComponent {
  private readonly cloudService = inject(CloudService);
  private readonly toast = inject(ToastService);
  private readonly dialogRef = inject(MatDialogRef<BackfillDialogComponent>);
  readonly data: BackfillDialogData = inject(MAT_DIALOG_DATA);

  submitting = signal(false);
  selectedMonths = signal(12);

  readonly options: BackfillOption[] = [
    { value: 1,  label: '1 Month',   description: 'Last 30 days',           icon: 'calendar_today' },
    { value: 3,  label: '3 Months',  description: 'Last quarter',           icon: 'date_range' },
    { value: 6,  label: '6 Months',  description: 'Last half year',         icon: 'event_note' },
    { value: 12, label: '12 Months', description: 'Full year of data',      icon: 'calendar_month', recommended: true },
  ];

  select(value: number): void {
    this.selectedMonths.set(value);
  }

  onSync(): void {
    this.submitting.set(true);
    this.cloudService.triggerBackfill(this.data.accountId, { months: this.selectedMonths() }).subscribe({
      next: () => {
        this.toast.success('Historical data sync started');
        this.dialogRef.close(true);
      },
      error: (err) => {
        this.submitting.set(false);
        this.toast.error(err?.error?.message || 'Failed to start sync');
      },
    });
  }
}
