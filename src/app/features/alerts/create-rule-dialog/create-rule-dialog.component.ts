import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AlertsService } from '../services/alerts.service';
import { ToastService } from '../../../core/services/toast.service';

const RULE_TYPES = ['COST', 'SECURITY', 'HEALTH', 'SSL'] as const;

@Component({
  selector: 'vy-create-rule-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatProgressSpinnerModule,
  ],
  templateUrl: './create-rule-dialog.component.html',
  styleUrl: './create-rule-dialog.component.scss',
})
export class CreateRuleDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly alertsService = inject(AlertsService);
  private readonly toast = inject(ToastService);
  private readonly dialogRef = inject(MatDialogRef<CreateRuleDialogComponent>);

  submitting = signal(false);

  ruleTypes = RULE_TYPES;

  form = this.fb.nonNullable.group({
    ruleType: ['', Validators.required],
    threshold: [0],
  });

  buildConditionJson(): Record<string, unknown> {
    const ruleType = this.form.getRawValue().ruleType;
    const threshold = this.form.getRawValue().threshold;
    switch (ruleType) {
      case 'COST':
        return { maxSpend: threshold };
      case 'SECURITY':
        return { minScore: threshold };
      case 'HEALTH':
        return { offlineMinutes: threshold };
      case 'SSL':
        return { expiryDays: threshold };
      default:
        return { threshold };
    }
  }

  getThresholdLabel(): string {
    switch (this.form.getRawValue().ruleType) {
      case 'COST': return 'Max Spend ($)';
      case 'SECURITY': return 'Minimum Score';
      case 'HEALTH': return 'Offline Duration (minutes)';
      case 'SSL': return 'Days Before Expiry';
      default: return 'Threshold';
    }
  }

  onCreate(): void {
    if (this.form.invalid) return;
    this.submitting.set(true);
    const { ruleType } = this.form.getRawValue();
    this.alertsService.createRule({
      ruleType,
      conditionJson: this.buildConditionJson(),
    }).subscribe({
      next: () => { this.toast.success('Alert rule created'); this.dialogRef.close(true); },
      error: err => { this.submitting.set(false); this.toast.error(err?.error?.message || 'Failed to create rule'); },
    });
  }
}
