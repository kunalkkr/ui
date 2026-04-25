import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { SuperAdminService } from '../services/super-admin.service';
import { TokenService } from '../../../core/token/token.service';
import { SaPermission } from '../../../core/models/enums.model';
import { Announcement } from '../../../core/models/super-admin.model';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'vy-announcement-list',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatButtonModule, MatIconModule, MatTooltipModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatProgressSpinnerModule, MatSnackBarModule,
    PageHeaderComponent, EmptyStateComponent,
  ],
  templateUrl: './announcement-list.component.html',
  styleUrl: './announcement-list.component.scss',
})
export class AnnouncementListComponent implements OnInit {
  private readonly service = inject(SuperAdminService);
  private readonly fb = inject(FormBuilder);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  readonly tokenService = inject(TokenService);
  readonly SaPermission = SaPermission;

  announcements = signal<Announcement[]>([]);
  loading = signal(true);
  showForm = signal(false);
  creating = signal(false);

  form = this.fb.nonNullable.group({
    title: ['', Validators.required],
    body: ['', Validators.required],
    severity: ['info', Validators.required],
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.service.getAnnouncements().subscribe({
      next: data => { this.announcements.set(data); this.loading.set(false); },
      error: () => { this.loading.set(false); this.snackBar.open('Failed to load announcements', 'Close', { duration: 3000 }); },
    });
  }

  openForm(): void { this.showForm.set(true); }

  cancel(): void {
    this.form.reset({ title: '', body: '', severity: 'info' });
    this.showForm.set(false);
  }

  create(): void {
    if (this.form.invalid) return;
    this.creating.set(true);
    this.service.createAnnouncement(this.form.getRawValue()).subscribe({
      next: () => {
        this.creating.set(false);
        this.form.reset({ title: '', body: '', severity: 'info' });
        this.showForm.set(false);
        this.load();
        this.snackBar.open('Announcement posted', 'Close', { duration: 2500 });
      },
      error: () => { this.creating.set(false); this.snackBar.open('Failed to post announcement', 'Close', { duration: 3000 }); },
    });
  }

  remove(a: Announcement): void {
    this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Delete announcement', message: `Delete "${a.title}"? It will disappear from every tenant immediately.`, confirmLabel: 'Delete', warn: true },
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.service.deleteAnnouncement(a.oid).subscribe({
        next: () => { this.load(); this.snackBar.open('Announcement deleted', 'Close', { duration: 2000 }); },
        error: () => this.snackBar.open('Failed to delete', 'Close', { duration: 3000 }),
      });
    });
  }

  sevClass(s: string): string {
    switch ((s || '').toLowerCase()) {
      case 'critical': return 'chip-danger';
      case 'warning': return 'chip-warn';
      case 'success': return 'chip-success';
      case 'info':
      default: return 'chip-info';
    }
  }

  sevIcon(s: string): string {
    switch ((s || '').toLowerCase()) {
      case 'critical': return 'error';
      case 'warning': return 'warning';
      case 'success': return 'check_circle';
      default: return 'info';
    }
  }
}
