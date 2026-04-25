import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SeoService } from '../services/seo.service';
import { ToastService } from '../../../core/services/toast.service';

function urlValidator(control: AbstractControl): ValidationErrors | null {
  if (!control.value) return null;
  try {
    const url = new URL(control.value);
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? null
      : { invalidUrl: true };
  } catch {
    return { invalidUrl: true };
  }
}

@Component({
  selector: 'vy-seo-scan-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './seo-scan-dialog.component.html',
  styleUrl: './seo-scan-dialog.component.scss',
})
export class SeoScanDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly seoService = inject(SeoService);
  private readonly toast = inject(ToastService);
  private readonly dialogRef = inject(MatDialogRef<SeoScanDialogComponent>);

  form = this.fb.nonNullable.group({
    url: ['', [Validators.required, urlValidator]],
  });

  submitting = signal(false);

  onScan(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.seoService.triggerScan(this.form.getRawValue()).subscribe({
      next: () => {
        this.toast.success(
          'Scan initiated — headers & SSL ready, Lighthouse scores processing',
        );
        this.dialogRef.close(true);
      },
      error: err => {
        this.submitting.set(false);
        const msg =
          err?.error?.data?.url || err?.error?.message || 'Scan failed';
        this.toast.error(msg);
      },
    });
  }
}
