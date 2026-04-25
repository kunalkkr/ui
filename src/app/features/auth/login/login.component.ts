import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { TokenService } from '../../../core/token/token.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'vy-login',
  standalone: true,
  imports: [
    ReactiveFormsModule, RouterLink,
    MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly authStore = inject(AuthStore);
  private readonly tokenService = inject(TokenService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  loading = signal(false);
  showPassword = signal(false);

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    const { email, password } = this.form.getRawValue();
    const deviceId = this.tokenService.getDeviceId();
    this.authService.login({ email, password, deviceId }).subscribe({
      next: (response) => {
        if (response.deviceVerificationRequired) {
          this.loading.set(false);
          this.toast.warning('New device detected. Please verify with OTP.');
          this.router.navigate(['/auth/verify-device'], { queryParams: { email } });
          return;
        }
        const claims = this.tokenService.decodeToken();
        if (claims) this.authStore.setClaims(claims);
        this.tokenService.setHasCloudAccounts(response.hasCloudAccounts);
        this.toast.success('Welcome back!');
        if (response.hasCloudAccounts) {
          this.router.navigate(['/dashboard']);
        } else {
          this.router.navigate(['/onboarding/setup-cloud']);
        }
      },
      error: (err) => {
        this.loading.set(false);
        const message = err?.error?.message || 'Login failed';
        if (message.includes('Email not verified')) {
          this.toast.warning(message);
          this.router.navigate(['/auth/verify-email'], { queryParams: { email: this.form.getRawValue().email } });
        } else {
          this.toast.error(message);
        }
      },
    });
  }
}
