import { Component, inject, OnInit, signal } from '@angular/core';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { UsersService } from '../services/users.service';
import { ToastService } from '../../../core/services/toast.service';
import { TokenService } from '../../../core/token/token.service';
import { UserResponse } from '../../../core/models';
import { Permission } from '../../../core/models/enums.model';
import { UserFormDialogComponent } from '../user-form-dialog/user-form-dialog.component';

@Component({
  selector: 'vy-user-list',
  standalone: true,
  imports: [
    MatTableModule, MatPaginatorModule, MatButtonModule, MatIconModule, MatChipsModule,
    PageHeaderComponent, EmptyStateComponent,
  ],
  templateUrl: './user-list.component.html',
  styleUrl: './user-list.component.scss',
})
export class UserListComponent implements OnInit {
  private readonly usersService = inject(UsersService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);
  readonly tokenService = inject(TokenService);
  readonly Permission = Permission;

  displayedColumns = ['email', 'role', 'permissions', 'actions'];
  dataSource = new MatTableDataSource<UserResponse>();
  users = signal<UserResponse[]>([]);
  totalElements = signal(0);
  loading = signal(true);

  ngOnInit(): void {
    this.loadUsers(0, 10);
  }

  onPage(event: PageEvent): void {
    this.loadUsers(event.pageIndex, event.pageSize);
  }

  openCreateDialog(): void {
    const dialogRef = this.dialog.open(UserFormDialogComponent, { width: '640px', data: { mode: 'create' } });
    dialogRef.afterClosed().subscribe(result => {
      if (result) this.loadUsers(0, 10);
    });
  }

  openEditDialog(user: UserResponse): void {
    const dialogRef = this.dialog.open(UserFormDialogComponent, { width: '640px', data: { mode: 'edit', user } });
    dialogRef.afterClosed().subscribe(result => {
      if (result) this.loadUsers(0, 10);
    });
  }

  confirmDelete(user: UserResponse): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Delete User', message: `Are you sure you want to delete ${user.email}?`, confirmLabel: 'Delete', warn: true } as ConfirmDialogData,
    });
    dialogRef.afterClosed().subscribe(confirmed => {
      if (confirmed) {
        this.usersService.deleteUser(user.oid).subscribe({
          next: () => { this.toast.success('User deleted'); this.loadUsers(0, 10); },
          error: () => this.toast.error('Failed to delete user'),
        });
      }
    });
  }

  private loadUsers(page: number, size: number): void {
    this.loading.set(true);
    this.usersService.getUsers({ page, size }).subscribe({
      next: res => {
        this.users.set(res.content);
        this.dataSource.data = res.content;
        this.totalElements.set(res.totalElements);
        this.loading.set(false);
      },
      error: () => { this.toast.error('Failed to load users'); this.loading.set(false); },
    });
  }
}
