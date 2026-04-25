import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatStepperModule } from '@angular/material/stepper';
import { CloudService } from '../../cloud/services/cloud.service';
import { TokenService } from '../../../core/token/token.service';
import { ToastService } from '../../../core/services/toast.service';
import { CloudConnectRequest } from '../../../core/models';

@Component({
  selector: 'vy-setup-cloud',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule,
    MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatStepperModule,
  ],
  templateUrl: './setup-cloud.component.html',
  styleUrl: './setup-cloud.component.scss',
})
export class SetupCloudComponent {
  private readonly fb = inject(FormBuilder);
  private readonly cloudService = inject(CloudService);
  private readonly tokenService = inject(TokenService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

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
      if (creds.roleArn) request.roleArn = creds.roleArn;
      if (creds.accessKeyId) request.accessKeyId = creds.accessKeyId;
      if (creds.secretAccessKey) request.secretAccessKey = creds.secretAccessKey;
    } else if (providerValue.provider === 'AZURE') {
      if (creds.tenantIdAzure) request.tenantIdAzure = creds.tenantIdAzure;
      if (creds.clientId) request.clientId = creds.clientId;
      if (creds.clientSecret) request.clientSecret = creds.clientSecret;
      if (creds.subscriptionId) request.subscriptionId = creds.subscriptionId;
    } else if (providerValue.provider === 'GCP') {
      if (creds.serviceAccountJson) request.serviceAccountJson = creds.serviceAccountJson;
    }

    this.submitting.set(true);
    this.cloudService.connect(request).subscribe({
      next: () => {
        this.tokenService.setHasCloudAccounts(true);
        this.toast.success('Cloud account connected successfully!');
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.submitting.set(false);
        this.toast.error(err?.error?.message || 'Connection failed');
      },
    });
  }
}
