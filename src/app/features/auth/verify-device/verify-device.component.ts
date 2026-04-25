import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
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
  selector: 'vy-verify-device',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule,
  ],
  templateUrl: './verify-device.component.html',
  styleUrl: './verify-device.component.scss',
})
export class VerifyDeviceComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly authStore = inject(AuthStore);
  private readonly tokenService = inject(TokenService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  email = '';
  form = this.fb.nonNullable.group({
    otp: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6), Validators.pattern(/^\d{6}$/)]],
  });

  loading = signal(false);
  resending = signal(false);
  countdown = signal(0);
  private countdownInterval: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.email = this.route.snapshot.queryParams['email'] || '';
    if (!this.email) {
      this.router.navigate(['/auth/login']);
    }
  }

  ngOnDestroy(): void {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    const deviceId = this.tokenService.getDeviceId();
    this.authService.verifyDevice({ email: this.email, otp: this.form.getRawValue().otp, deviceId }).subscribe({
      next: (response) => {
        const claims = this.tokenService.decodeToken();
        if (claims) this.authStore.setClaims(claims);
        this.tokenService.setHasCloudAccounts(response.hasCloudAccounts);
        this.toast.success('Device verified successfully!');
        if (response.hasCloudAccounts) {
          this.router.navigate(['/dashboard']);
        } else {
          this.router.navigate(['/onboarding/setup-cloud']);
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.error(err?.error?.message || 'Verification failed');
      },
    });
  }

  onResend(): void {
    this.resending.set(true);
    this.authService.resendOtp({ email: this.email }).subscribe({
      next: () => {
        this.resending.set(false);
        this.toast.success('Verification code resent!');
        this.startCountdown();
      },
      error: (err) => {
        this.resending.set(false);
        this.toast.error(err?.error?.message || 'Failed to resend code');
      },
    });
  }

  private startCountdown(): void {
    this.countdown.set(60);
    if (this.countdownInterval) clearInterval(this.countdownInterval);
    this.countdownInterval = setInterval(() => {
      const current = this.countdown();
      if (current <= 1) {
        this.countdown.set(0);
        if (this.countdownInterval) clearInterval(this.countdownInterval);
      } else {
        this.countdown.set(current - 1);
      }
    }, 1000);
  }
}
