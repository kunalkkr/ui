import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AlertsService } from '../services/alerts.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'vy-smtp-config-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatProgressSpinnerModule,
  ],
  templateUrl: './smtp-config-dialog.component.html',
  styleUrl: './smtp-config-dialog.component.scss',
})
export class SmtpConfigDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly alertsService = inject(AlertsService);
  private readonly toast = inject(ToastService);
  private readonly dialogRef = inject(MatDialogRef<SmtpConfigDialogComponent>);

  submitting = signal(false);

  form = this.fb.nonNullable.group({
    smtpHost: ['', Validators.required],
    smtpPort: [587, Validators.required],
    smtpUsername: ['', Validators.required],
    smtpPassword: ['', Validators.required],
    fromEmail: ['', [Validators.required, Validators.email]],
    testRecipient: ['', [Validators.required, Validators.email]],
  });

  onTest(): void {
    if (this.form.invalid) return;
    this.submitting.set(true);
    this.alertsService.testSmtp(this.form.getRawValue()).subscribe({
      next: () => { this.toast.success('SMTP test successful! Configuration saved.'); this.dialogRef.close(true); },
      error: err => { this.submitting.set(false); this.toast.error(err?.error?.message || 'SMTP test failed'); },
    });
  }
}
