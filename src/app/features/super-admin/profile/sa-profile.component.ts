import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SuperAdminService } from '../services/super-admin.service';
import { SA_ROLE_LABELS } from '../../../core/models/enums.model';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';

interface SaProfile {
  oid: string;
  email: string;
  name: string;
  role: { code: number; name: string };
  mfaEnabled: boolean;
  lastLoginAt: string;
}

@Component({
  selector: 'vy-sa-profile',
  standalone: true,
  imports: [
    CommonModule, DatePipe, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatTooltipModule,
    MatPaginatorModule, MatProgressSpinnerModule, MatSnackBarModule,
    PageHeaderComponent,
  ],
  templateUrl: './sa-profile.component.html',
  styleUrl: './sa-profile.component.scss',
})
export class SaProfileComponent implements OnInit {
  private readonly service = inject(SuperAdminService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly fb = inject(FormBuilder);

  profile = signal<SaProfile | null>(null);
  loading = signal(true);
  savingName = signal(false);
  savingPassword = signal(false);
  savingMfa = signal(false);

  mfaSetupData = signal<{ uri: string; secret?: string } | null>(null);
  mfaQrDataUrl = signal<string>('');

  loginHistory = signal<Record<string, unknown>[]>([]);
  historyTotalElements = signal(0);
  historyPage = signal(0);
  loadingHistory = signal(false);

  roleLabel = signal('');

  hideCurrentPw = signal(true);
  hideNewPw = signal(true);
  hideConfirmPw = signal(true);

  nameForm: FormGroup = this.fb.group({
    name: ['', Validators.required],
  });

  passwordForm: FormGroup = this.fb.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(12)]],
    confirmPassword: ['', Validators.required],
  }, { validators: this.passwordMatchValidator });

  mfaDisableForm: FormGroup = this.fb.group({
    totpCode: ['', Validators.required],
  });

  mfaVerifyForm: FormGroup = this.fb.group({
    totpCode: ['', Validators.required],
  });

  ngOnInit(): void {
    this.loadProfile();
    this.loadLoginHistory();
  }

  // ── Profile ──
  loadProfile(): void {
    this.loading.set(true);
    this.service.getProfile().subscribe({
      next: (data) => {
        this.profile.set(data);
        this.nameForm.patchValue({ name: data['name'] ?? '' });
        this.nameForm.markAsPristine();
        const role = data['role'] as { code: number; name: string } | number;
        const roleCode = typeof role === 'object' ? role.code : (data['saRole'] as number ?? role);
        this.roleLabel.set(SA_ROLE_LABELS[roleCode] ?? (typeof role === 'object' ? role.name : `Role ${roleCode}`));
        this.loading.set(false);
      },
      error: () => { this.snackBar.open('Failed to load profile', 'Close', { duration: 4000 }); this.loading.set(false); },
    });
  }

  updateName(): void {
    if (this.nameForm.invalid) return;
    this.savingName.set(true);
    this.service.updateProfile({ name: this.nameForm.value.name.trim() }).subscribe({
      next: () => {
        this.snackBar.open('Name updated', 'Close', { duration: 2500 });
        this.savingName.set(false);
        this.nameForm.markAsPristine();
        this.profile.update(p => p ? { ...p, name: this.nameForm.value.name.trim() } : p);
      },
      error: () => { this.snackBar.open('Failed to update name', 'Close', { duration: 4000 }); this.savingName.set(false); },
    });
  }

  // ── Password ──
  changePassword(): void {
    if (this.passwordForm.invalid) return;
    this.savingPassword.set(true);
    const { currentPassword, newPassword } = this.passwordForm.value;
    this.service.changePassword({ currentPassword, newPassword }).subscribe({
      next: () => {
        this.snackBar.open('Password changed', 'Close', { duration: 2500 });
        this.savingPassword.set(false);
        this.passwordForm.reset();
      },
      error: () => { this.snackBar.open('Failed to change password', 'Close', { duration: 4000 }); this.savingPassword.set(false); },
    });
  }

  // ── MFA (now uses service methods, not service['api']) ──
  setupMfa(): void {
    this.savingMfa.set(true);
    this.service.setupMfa().subscribe({
      next: async (data) => {
        this.mfaSetupData.set({ uri: data.qrCodeUri, secret: data.secret });
        try {
          const QRCode = await import('qrcode');
          const dataUrl = await QRCode.toDataURL(data.qrCodeUri, { width: 200, margin: 2 });
          this.mfaQrDataUrl.set(dataUrl);
        } catch {
          // fall back to secret entry
        }
        this.savingMfa.set(false);
      },
      error: () => { this.snackBar.open('Failed to initiate MFA setup', 'Close', { duration: 4000 }); this.savingMfa.set(false); },
    });
  }

  verifyAndEnableMfa(): void {
    if (this.mfaVerifyForm.invalid) return;
    this.savingMfa.set(true);
    const code = this.mfaVerifyForm.value.totpCode;
    this.service.verifyMfa(code).subscribe({
      next: () => {
        this.snackBar.open('MFA enabled', 'Close', { duration: 2500 });
        this.savingMfa.set(false);
        this.mfaSetupData.set(null);
        this.mfaQrDataUrl.set('');
        this.mfaVerifyForm.reset();
        this.profile.update(p => p ? { ...p, mfaEnabled: true } : p);
      },
      error: () => { this.snackBar.open('Invalid verification code', 'Close', { duration: 4000 }); this.savingMfa.set(false); },
    });
  }

  cancelMfaSetup(): void {
    this.mfaSetupData.set(null);
    this.mfaQrDataUrl.set('');
    this.mfaVerifyForm.reset();
  }

  disableMfa(): void {
    if (this.mfaDisableForm.invalid) return;
    this.savingMfa.set(true);
    const code = this.mfaDisableForm.value.totpCode;
    this.service.disableMfa(code).subscribe({
      next: () => {
        this.snackBar.open('MFA disabled', 'Close', { duration: 2500 });
        this.savingMfa.set(false);
        this.mfaDisableForm.reset();
        this.profile.update(p => p ? { ...p, mfaEnabled: false } : p);
      },
      error: () => { this.snackBar.open('Failed to disable MFA — check your code.', 'Close', { duration: 4000 }); this.savingMfa.set(false); },
    });
  }

  // ── Login history ──
  loadLoginHistory(): void {
    this.loadingHistory.set(true);
    this.service.getLoginHistory({ page: this.historyPage(), size: 10 }).subscribe({
      next: (res) => { this.loginHistory.set(res.content); this.historyTotalElements.set(res.totalElements); this.loadingHistory.set(false); },
      error: () => { this.snackBar.open('Failed to load login history', 'Close', { duration: 4000 }); this.loadingHistory.set(false); },
    });
  }

  onHistoryPage(e: PageEvent): void { this.historyPage.set(e.pageIndex); this.loadLoginHistory(); }

  copySecret(s: string): void {
    navigator.clipboard.writeText(s).catch(() => {});
    this.snackBar.open('Secret copied', 'Close', { duration: 1500 });
  }

  // ── Validators ──
  private passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const newPassword = control.get('newPassword')?.value;
    const confirmPassword = control.get('confirmPassword')?.value;
    if (newPassword && confirmPassword && newPassword !== confirmPassword) {
      control.get('confirmPassword')?.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }
    return null;
  }
}
