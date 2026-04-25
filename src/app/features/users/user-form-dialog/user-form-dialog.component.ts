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
import { UsersService } from '../services/users.service';
import { CloudService } from '../../cloud/services/cloud.service';
import { ToastService } from '../../../core/services/toast.service';
import { Role } from '../../../core/models/enums.model';
import { UserResponse, ModulePermissions, CloudAccount } from '../../../core/models';

interface DialogData {
  mode: 'create' | 'edit';
  user?: UserResponse;
}

interface RoleOption {
  code: number;
  name: string;
}

@Component({
  selector: 'vy-user-form-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatCheckboxModule, MatExpansionModule, MatProgressSpinnerModule,
  ],
  templateUrl: './user-form-dialog.component.html',
  styleUrl: './user-form-dialog.component.scss',
})
export class UserFormDialogComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly usersService = inject(UsersService);
  private readonly cloudService = inject(CloudService);
  private readonly toast = inject(ToastService);
  private readonly dialogRef = inject(MatDialogRef<UserFormDialogComponent>);
  readonly data: DialogData = inject(MAT_DIALOG_DATA);

  modules = signal<ModulePermissions[]>([]);
  cloudAccounts = signal<CloudAccount[]>([]);
  selectedPermissions = signal<Set<number>>(new Set());
  submitting = signal(false);

  roleOptions: RoleOption[] = [
    { code: Role.SUB_ADMIN_FINANCE, name: 'Sub Admin - Finance' },
    { code: Role.SUB_ADMIN_TECH, name: 'Sub Admin - Tech' },
  ];

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    role: [0 as number, Validators.required],
    cloudAccountIds: [[] as string[]],
  });

  ngOnInit(): void {
    this.usersService.getModules().subscribe(modules => this.modules.set(modules));
    this.cloudService.getAccounts({ page: 0, size: 100 }).subscribe(res => this.cloudAccounts.set(res.content));

    if (this.data.mode === 'edit' && this.data.user) {
      const user = this.data.user;
      this.form.patchValue({
        role: user.role.code,
        cloudAccountIds: user.cloudAccounts?.map(ca => ca.oid) ?? [],
      });
      // Extract all permission item codes from nested structure
      const permCodes = new Set<number>();
      for (const mod of user.permissions) {
        for (const item of mod.items) {
          permCodes.add(item.code);
        }
      }
      this.selectedPermissions.set(permCodes);
      this.form.get('email')?.disable();
      this.form.get('password')?.disable();
    }
  }

  togglePermission(code: number, checked: boolean): void {
    const current = new Set(this.selectedPermissions());
    if (checked) current.add(code); else current.delete(code);
    this.selectedPermissions.set(current);
  }

  getSelectedCount(module: ModulePermissions): number {
    return module.items.filter(item => this.selectedPermissions().has(item.code)).length;
  }

  onSubmit(): void {
    if (this.form.invalid && this.data.mode === 'create') {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const permissions = [...this.selectedPermissions()];
    const cloudAccountIds = this.form.get('cloudAccountIds')?.value ?? [];
    const roleCode = this.form.get('role')!.value!;

    if (this.data.mode === 'create') {
      this.usersService.createUser({
        email: this.form.get('email')!.value!,
        password: this.form.get('password')!.value!,
        role: roleCode,
        permissions,
        cloudAccountIds,
      }).subscribe({
        next: () => { this.toast.success('User created'); this.dialogRef.close(true); },
        error: (err) => { this.submitting.set(false); this.toast.error(err?.error?.message || 'Failed to create user'); },
      });
    } else {
      this.usersService.updateUser(this.data.user!.oid, {
        role: roleCode,
        permissions,
        cloudAccountIds,
      }).subscribe({
        next: () => { this.toast.success('User updated'); this.dialogRef.close(true); },
        error: (err) => { this.submitting.set(false); this.toast.error(err?.error?.message || 'Failed to update user'); },
      });
    }
  }
}
