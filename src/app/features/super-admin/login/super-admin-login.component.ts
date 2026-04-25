import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { SuperAdminAuthService } from '../services/super-admin-auth.service';

@Component({
  selector: 'vy-super-admin-login',
  standalone: true,
  imports: [ReactiveFormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule],
  templateUrl: './super-admin-login.component.html',
  styleUrl: './super-admin-login.component.scss',
})
export class SuperAdminLoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(SuperAdminAuthService);
  private readonly router = inject(Router);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  loading = signal(false);
  error = signal('');
  showPassword = signal(false);
  mfaRequired = signal(false);
  totpCode = signal('');

  onSubmit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.error.set('');

    const request = {
      ...this.form.getRawValue(),
      ...(this.mfaRequired() ? { totpCode: this.totpCode() } : {}),
    };

    this.authService.login(request).subscribe({
      next: (data) => {
        this.loading.set(false);
        if (data.mfaRequired && !data.accessToken) {
          this.mfaRequired.set(true);
          return;
        }
        this.router.navigate(['/superadmin/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message ?? 'Invalid credentials');
      },
    });
  }
}
