import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatStepperModule } from '@angular/material/stepper';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CloudService } from '../services/cloud.service';
import { ToastService } from '../../../core/services/toast.service';
import { CloudConnectRequest } from '../../../core/models';

@Component({
  selector: 'vy-cloud-connect-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule, MatStepperModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatProgressSpinnerModule,
  ],
  templateUrl: './cloud-connect-dialog.component.html',
  styleUrl: './cloud-connect-dialog.component.scss',
})
export class CloudConnectDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly cloudService = inject(CloudService);
  private readonly toast = inject(ToastService);
  private readonly dialogRef = inject(MatDialogRef<CloudConnectDialogComponent>);

  submitting = signal(false);

  providerForm = this.fb.nonNullable.group({
    accountName: ['', Validators.required],
    provider: ['', Validators.required],
    region: [''],
  });

  credentialsForm = this.fb.group({
    roleArn: [''],
    accessKeyId: [''],
    secretAccessKey: [''],
    tenantIdAzure: [''],
    clientId: [''],
    clientSecret: [''],
    subscriptionId: [''],
    serviceAccountJson: [''],
  });

  onProviderChange(): void {
    this.credentialsForm.reset();
  }

  onConnect(): void {
    const providerValue = this.providerForm.getRawValue();
    const creds = this.credentialsForm.getRawValue();

    const request: CloudConnectRequest = {
      provider: providerValue.provider,
      accountName: providerValue.accountName || undefined,
      region: providerValue.region || undefined,
    };

    if (providerValue.provider === 'AWS') {
      if (creds.roleArn) {
        request.roleArn = creds.roleArn;
      }
      if (creds.accessKeyId) {
        request.accessKeyId = creds.accessKeyId;
      }
      if (creds.secretAccessKey) {
        request.secretAccessKey = creds.secretAccessKey;
      }
    } else if (providerValue.provider === 'AZURE') {
      if (creds.tenantIdAzure) {
        request.tenantIdAzure = creds.tenantIdAzure;
      }
      if (creds.clientId) {
        request.clientId = creds.clientId;
      }
      if (creds.clientSecret) {
        request.clientSecret = creds.clientSecret;
      }
      if (creds.subscriptionId) {
        request.subscriptionId = creds.subscriptionId;
      }
    } else if (providerValue.provider === 'GCP') {
      if (creds.serviceAccountJson) {
        request.serviceAccountJson = creds.serviceAccountJson;
      }
    }

    this.submitting.set(true);
    this.cloudService.connect(request).subscribe({
      next: () => {
        this.toast.success('Cloud account connected!');
        this.dialogRef.close(true);
      },
      error: (err) => {
        this.submitting.set(false);
        this.toast.error(err?.error?.message || 'Connection failed');
      },
    });
  }
}
