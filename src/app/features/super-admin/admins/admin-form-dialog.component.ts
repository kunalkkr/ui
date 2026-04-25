import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleChange, MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SuperAdminService } from '../services/super-admin.service';
import { UsersService } from '../../users/services/users.service';
import { SuperAdminUser, CreateSuperAdminRequest, UpdateSuperAdminRequest } from '../../../core/models/super-admin.model';
import { SuperAdminRole, SA_ROLE_LABELS } from '../../../core/models/enums.model';
import { ModulePermissions } from '../../../core/models/user.model';

interface DialogData {
  mode: 'create' | 'edit';
  admin?: SuperAdminUser;
}

@Component({
  selector: 'vy-admin-form-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatButtonModule, MatCheckboxModule, MatExpansionModule,
    MatProgressSpinnerModule, MatSlideToggleModule, MatChipsModule,
    MatIconModule, MatDividerModule, MatSnackBarModule,
  ],
  templateUrl: './admin-form-dialog.component.html',
  styleUrl: './admin-form-dialog.component.scss',
})
export class AdminFormDialogComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(SuperAdminService);
  private readonly usersService = inject(UsersService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialogRef = inject(MatDialogRef<AdminFormDialogComponent>);
  readonly data: DialogData = inject(MAT_DIALOG_DATA);

  roleOptions = [
    { code: SuperAdminRole.OWNER, name: SA_ROLE_LABELS[SuperAdminRole.OWNER] },
    { code: SuperAdminRole.OPERATOR, name: SA_ROLE_LABELS[SuperAdminRole.OPERATOR] },
    { code: SuperAdminRole.VIEWER, name: SA_ROLE_LABELS[SuperAdminRole.VIEWER] },
  ];

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(12)]],
    name: ['', Validators.required],
    role: [SuperAdminRole.OPERATOR as number, Validators.required],
  });

  saModules = signal<{ module: { code: number; name: string }; items: { code: number; name: string }[] }[]>([]);
  tenantModules = signal<ModulePermissions[]>([]);
  tenants = signal<{ oid: string; companyName: string }[]>([]);

  selectedSaPerms = signal(new Set<number>());
  selectedImpPerms = signal(new Set<number>());
  allTenantsAccess = signal(true);
  selectedTenantIds = signal<string[]>([]);
  fullImpersonation = signal(true);
  saving = signal(false);

  ngOnInit() {
    this.service.getAdminModules().subscribe(m => this.saModules.set(m));
    this.service.getCostTenants().subscribe(t => this.tenants.set(t));
    this.usersService.getModules().subscribe(m => this.tenantModules.set(m));

    if (this.data.mode === 'edit' && this.data.admin) {
      const a = this.data.admin;
      this.form.patchValue({ role: a.role.code });
      const saPerms = new Set<number>();
      a.permissions.forEach(m => m.items.forEach(p => saPerms.add(p.code)));
      this.selectedSaPerms.set(saPerms);
      this.allTenantsAccess.set(a.allTenantsAccess);
      this.selectedTenantIds.set(a.assignedTenants?.map(t => t.oid) ?? []);
      if (a.impersonationPermissions?.length) {
        this.fullImpersonation.set(false);
        const impPerms = new Set<number>();
        a.impersonationPermissions.forEach(m => m.items.forEach(p => impPerms.add(p.code)));
        this.selectedImpPerms.set(impPerms);
      }
    }
  }

  toggle(code: number, checked: boolean, setSignal: typeof this.selectedSaPerms) {
    const next = new Set(setSignal());
    checked ? next.add(code) : next.delete(code);
    setSignal.set(next);
  }

  countSelected(mod: { items: { code: number }[] }, setSignal: typeof this.selectedSaPerms): number {
    const s = setSignal();
    return mod.items.filter(p => s.has(p.code)).length;
  }

  selectAll(mod: { items: { code: number }[] }, setSignal: typeof this.selectedSaPerms) {
    const next = new Set(setSignal());
    mod.items.forEach(p => next.add(p.code));
    setSignal.set(next);
  }

  deselectAll(mod: { items: { code: number }[] }, setSignal: typeof this.selectedSaPerms) {
    const next = new Set(setSignal());
    mod.items.forEach(p => next.delete(p.code));
    setSignal.set(next);
  }

  onAllTenantsToggle(event: MatSlideToggleChange) {
    this.allTenantsAccess.set(event.checked);
  }

  onFullImpersonationToggle(event: MatSlideToggleChange) {
    this.fullImpersonation.set(event.checked);
    if (event.checked) {
      this.selectedImpPerms.set(new Set());
    }
  }

  save() {
    if (this.data.mode === 'create' && this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);

    const base = {
      role: this.form.value.role!,
      permissions: [...this.selectedSaPerms()],
      allTenantsAccess: this.allTenantsAccess(),
      assignedTenantIds: this.allTenantsAccess() ? [] : this.selectedTenantIds(),
      impersonationPermissions: this.fullImpersonation() ? [] : [...this.selectedImpPerms()],
    };

    if (this.data.mode === 'create') {
      const body: CreateSuperAdminRequest = {
        ...base,
        email: this.form.value.email!,
        password: this.form.value.password!,
        name: this.form.value.name!,
      };
      this.service.createAdmin(body).subscribe({
        next: () => { this.dialogRef.close(true); this.snackBar.open('Admin created', 'Close', { duration: 3000 }); },
        error: (e) => { this.saving.set(false); this.snackBar.open(e.error?.message ?? 'Failed', 'Close', { duration: 5000 }); },
      });
    } else {
      const body: UpdateSuperAdminRequest = base;
      this.service.updateAdmin(this.data.admin!.oid, body).subscribe({
        next: () => { this.dialogRef.close(true); this.snackBar.open('Admin updated', 'Close', { duration: 3000 }); },
        error: (e) => { this.saving.set(false); this.snackBar.open(e.error?.message ?? 'Failed', 'Close', { duration: 5000 }); },
      });
    }
  }
}
