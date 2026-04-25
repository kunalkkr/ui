import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ReportsService } from '../services/reports.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'vy-generate-report-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatSelectModule, MatButtonModule, MatProgressSpinnerModule,
  ],
  templateUrl: './generate-report-dialog.component.html',
  styleUrl: './generate-report-dialog.component.scss',
})
export class GenerateReportDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly reportsService = inject(ReportsService);
  private readonly toast = inject(ToastService);
  private readonly dialogRef = inject(MatDialogRef<GenerateReportDialogComponent>);

  submitting = signal(false);

  form = this.fb.nonNullable.group({
    reportType: ['', Validators.required],
  });

  onGenerate(): void {
    if (this.form.invalid) return;
    this.submitting.set(true);
    const { reportType } = this.form.getRawValue();
    this.reportsService.generate({ reportType }).subscribe({
      next: () => { this.toast.success('Report generation started'); this.dialogRef.close(true); },
      error: err => { this.submitting.set(false); this.toast.error(err?.error?.message || 'Failed to generate report'); },
    });
  }
}
