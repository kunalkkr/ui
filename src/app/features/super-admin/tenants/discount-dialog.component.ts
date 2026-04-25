import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TenantDiscountRequest } from '../../../core/models/billing.model';

export interface DiscountDialogData {
  tenantName: string;
  currentPercent: number | null;
}

@Component({
  selector: 'vy-discount-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule],
  templateUrl: './discount-dialog.component.html',
  styleUrl: './discount-dialog.component.scss',
})
export class DiscountDialogComponent {
  readonly data = inject<DiscountDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<DiscountDialogComponent>);

  percent: number = this.data.currentPercent ?? 0;
  effectiveFrom: string = new Date().toISOString().split('T')[0];
  notes = '';

  percentError(): string | null {
    const p = Number(this.percent);
    if (Number.isNaN(p)) return 'Enter a number.';
    if (p < 0 || p > 100) return 'Must be between 0 and 100.';
    return null;
  }

  isValid(): boolean {
    return !this.percentError() && !!this.effectiveFrom;
  }

  submit(): void {
    if (!this.isValid()) return;
    const body: TenantDiscountRequest = {
      discountPercent: Number(this.percent),
      effectiveFrom: this.effectiveFrom,
      notes: this.notes.trim() || undefined,
    };
    this.ref.close(body);
  }

  cancel(): void { this.ref.close(); }
}
