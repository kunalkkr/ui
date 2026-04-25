import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';

import { CloudCredentialService } from '../../monitoring/cloud-monitors/services/cloud-credential.service';
import {
  AddCredentialsRequest,
  CloudCredentials,
  CloudProviderFamily,
} from '../../monitoring/cloud-monitors/models/cloud-monitor.model';
import {MatTooltip} from '@angular/material/tooltip';

/**
 * Phase 11 S17 — Settings → Cloud Credentials. Operators add/remove
 * cloud-provider credential slugs from this page; the backend stores
 * the encrypted blob via the existing Phase 8 CredentialEncryptor.
 *
 * The page shows the list of stored credentials (with validation
 * status) and an inline form for adding a new AWS credential set.
 * GCP/Azure UIs will arrive with S19/S20 — for now AWS is the only
 * family S17 ships adapters for.
 */
@Component({
  selector: 'vy-cloud-credentials-page',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    FormsModule,
    MatButtonModule,
    MatChipsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatTableModule,
    MatTooltip,
  ],
  template: `
    <div class="credentials-page">
      <header class="header">
        <div>
          <h1>Cloud Credentials</h1>
          <p class="subtitle">
            Encrypted AWS / GCP / Azure credentials used by cloud monitor adapters.
          </p>
        </div>
      </header>

      <section class="add">
        <h2>Add AWS credentials</h2>
        <form #f="ngForm" class="add-form" (ngSubmit)="save(f)">
          <mat-form-field appearance="outline">
            <mat-label>Slug</mat-label>
            <input
              matInput
              name="credentialsRef"
              [(ngModel)]="form.credentialsRef"
              required
              maxlength="120"
              placeholder="prod-aws-us-east-1" />
            <mat-hint>Lowercase, alphanumeric + hyphens. Immutable after save.</mat-hint>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Display name</mat-label>
            <input
              matInput
              name="displayName"
              [(ngModel)]="form.displayName"
              required
              maxlength="200" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Access Key ID</mat-label>
            <input
              matInput
              name="accessKeyId"
              [(ngModel)]="accessKeyId"
              required />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Secret Access Key</mat-label>
            <input
              matInput
              type="password"
              name="secretAccessKey"
              [(ngModel)]="secretAccessKey"
              required />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Default Region</mat-label>
            <input
              matInput
              name="region"
              [(ngModel)]="region"
              required
              placeholder="us-east-1" />
          </mat-form-field>
          <div class="form-actions">
            <button
              mat-flat-button
              color="primary"
              type="submit"
              [disabled]="saving() || f.invalid">
              {{ saving() ? 'Saving…' : 'Add' }}
            </button>
          </div>
        </form>
      </section>

      <section class="list">
        <h2>Stored credentials</h2>
        @if (loading()) {
          <div class="state-wrap"><mat-spinner diameter="24" /></div>
        } @else if (credentials().length === 0) {
          <p class="dim">No credentials stored yet.</p>
        } @else {
          <table mat-table [dataSource]="credentials()" class="creds-table">
            <ng-container matColumnDef="ref">
              <th mat-header-cell *matHeaderCellDef>Slug</th>
              <td mat-cell *matCellDef="let c">
                <strong>{{ c.credentialsRef }}</strong>
                <div class="dim">{{ c.displayName }}</div>
              </td>
            </ng-container>
            <ng-container matColumnDef="family">
              <th mat-header-cell *matHeaderCellDef>Family</th>
              <td mat-cell *matCellDef="let c">{{ c.providerFamily }}</td>
            </ng-container>
            <ng-container matColumnDef="valid">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let c">
                @if (c.valid) {
                  <mat-chip class="valid">valid</mat-chip>
                } @else {
                  <mat-chip class="invalid" [matTooltip]="c.lastValidationError || ''">
                    invalid
                  </mat-chip>
                }
              </td>
            </ng-container>
            <ng-container matColumnDef="created">
              <th mat-header-cell *matHeaderCellDef>Added</th>
              <td mat-cell *matCellDef="let c">
                {{ c.createdAt ? (c.createdAt | date: 'short') : '—' }}
              </td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let c">
                <button mat-icon-button (click)="deleteCred(c)">
                  <mat-icon>delete</mat-icon>
                </button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        }
      </section>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .credentials-page {
        padding: 24px;
      }
      .header h1 {
        margin: 0;
        font-size: 22px;
      }
      .subtitle {
        color: var(--vy-text-muted);
        font-size: 13px;
      }
      section {
        margin-top: 32px;
      }
      section h2 {
        font-size: 13px;
        text-transform: uppercase;
        color: var(--vy-text-muted);
        letter-spacing: 0.5px;
        margin: 0 0 12px;
      }
      .add-form {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 12px;
      }
      .form-actions {
        grid-column: 1 / -1;
        display: flex;
        justify-content: flex-end;
      }
      .creds-table {
        width: 100%;
      }
      .dim {
        color: var(--vy-text-muted);
        font-size: 11px;
      }
      .state-wrap {
        display: flex;
        justify-content: center;
        padding: 24px;
      }
      .valid {
        background: #dcfce7 !important;
        color: #166534 !important;
      }
      .invalid {
        background: #fee2e2 !important;
        color: #991b1b !important;
      }
    `,
  ],
})
export class CloudCredentialsPageComponent implements OnInit {
  private readonly api = inject(CloudCredentialService);
  private readonly snack = inject(MatSnackBar);

  readonly credentials = signal<CloudCredentials[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly columns = ['ref', 'family', 'valid', 'created', 'actions'];

  form: { credentialsRef: string; displayName: string; providerFamily: CloudProviderFamily } = {
    credentialsRef: '',
    displayName: '',
    providerFamily: 'AWS',
  };
  accessKeyId = '';
  secretAccessKey = '';
  region = 'us-east-1';

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.loading.set(true);
    this.api.list().subscribe({
      next: (list) => {
        this.credentials.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.credentials.set([]);
        this.loading.set(false);
      },
    });
  }

  save(form: NgForm): void {
    if (form.invalid) return;
    this.saving.set(true);
    const req: AddCredentialsRequest = {
      credentialsRef: this.form.credentialsRef.trim(),
      displayName: this.form.displayName.trim(),
      providerFamily: this.form.providerFamily,
      credentials: {
        accessKeyId: this.accessKeyId,
        secretAccessKey: this.secretAccessKey,
        region: this.region.trim(),
      },
    };
    this.api.add(req).subscribe({
      next: (c) => {
        this.snack.open(`Added ${c.credentialsRef}`, 'OK', { duration: 3000 });
        this.saving.set(false);
        this.resetForm(form);
        this.refresh();
      },
      error: (e) => {
        this.saving.set(false);
        this.snack.open(
          e?.error?.message ?? 'Failed to add credentials',
          'Dismiss',
          { duration: 5000 },
        );
      },
    });
  }

  deleteCred(c: CloudCredentials): void {
    if (!confirm(`Delete credentials "${c.credentialsRef}"?`)) return;
    this.api.delete(c.oid).subscribe({
      next: () => {
        this.snack.open('Credentials deleted', 'OK', { duration: 3000 });
        this.refresh();
      },
      error: (e) =>
        this.snack.open(
          e?.error?.message ?? 'Delete failed',
          'Dismiss',
          { duration: 5000 },
        ),
    });
  }

  private resetForm(form: NgForm): void {
    this.form = { credentialsRef: '', displayName: '', providerFamily: 'AWS' };
    this.accessKeyId = '';
    this.secretAccessKey = '';
    this.region = 'us-east-1';
    form.resetForm(this.form);
  }
}
