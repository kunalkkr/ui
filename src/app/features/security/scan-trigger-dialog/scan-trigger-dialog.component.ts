import { Component, inject, OnInit, signal } from '@angular/core';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SecurityService } from '../services/security.service';
import { CloudService } from '../../cloud/services/cloud.service';
import { ToastService } from '../../../core/services/toast.service';
import { CloudAccount } from '../../../core/models';

@Component({
  selector: 'vy-scan-trigger-dialog',
  standalone: true,
  imports: [MatDialogModule, MatFormFieldModule, MatSelectModule, MatButtonModule, MatProgressSpinnerModule],
  templateUrl: './scan-trigger-dialog.component.html',
  styleUrl: './scan-trigger-dialog.component.scss',
})
export class ScanTriggerDialogComponent implements OnInit {
  private readonly securityService = inject(SecurityService);
  private readonly cloudService = inject(CloudService);
  private readonly toast = inject(ToastService);
  private readonly dialogRef = inject(MatDialogRef<ScanTriggerDialogComponent>);

  accounts = signal<CloudAccount[]>([]);
  selectedAccountId: string | null = null;
  submitting = signal(false);

  ngOnInit(): void {
    this.cloudService.getAccounts({ page: 0, size: 100 }).subscribe(res => this.accounts.set(res.content));
  }

  onScan(): void {
    if (!this.selectedAccountId) return;
    this.submitting.set(true);
    this.securityService.triggerScan({ accountId: this.selectedAccountId }).subscribe({
      next: res => { this.toast.success(res.message || 'Scan queued successfully'); this.dialogRef.close(true); },
      error: err => { this.submitting.set(false); this.toast.error(err?.error?.message || 'Failed to trigger scan'); },
    });
  }
}
