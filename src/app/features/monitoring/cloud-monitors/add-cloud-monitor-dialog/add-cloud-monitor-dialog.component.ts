import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatStepperModule } from '@angular/material/stepper';
import { MatListModule } from '@angular/material/list';
import { MatSnackBar } from '@angular/material/snack-bar';

import { CloudMonitorService } from '../services/cloud-monitor.service';
import { CloudCredentialService } from '../services/cloud-credential.service';
import {
  AdapterConfigField,
  AdapterMetadata,
  CloudCredentials,
  CloudMonitor,
  DiscoveredCloudTarget,
} from '../models/cloud-monitor.model';

/**
 * Phase 11 S17 — three-step wizard for adding a cloud monitor.
 *
 *   1. Provider — pick which adapter to use
 *   2. Credentials — pick an existing credential slug (create new in Settings)
 *   3. Discover & select — call the adapter's discover endpoint, pick targets
 *
 * Each selected target becomes a CloudMonitor row; we POST them one at a time
 * so a single failure doesn't block the rest.
 */
@Component({
  selector: 'vy-add-cloud-monitor-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatListModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatStepperModule,
  ],
  template: `
    <h2 mat-dialog-title>Add cloud monitor</h2>
    <mat-dialog-content>
      <mat-stepper linear #stepper>
        <!-- Step 1: provider -->
        <mat-step [completed]="!!selectedAdapter()">
          <ng-template matStepLabel>Provider</ng-template>
          @if (loadingAdapters()) {
            <div class="state-wrap"><mat-spinner diameter="24" /></div>
          } @else {
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Provider</mat-label>
              <mat-select
                [(ngModel)]="selectedSlug"
                (selectionChange)="onProviderChange($event.value)">
                @for (a of adapters(); track a.providerSlug) {
                  <mat-option [value]="a.providerSlug">{{ a.displayName }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          }
          <div class="stepper-actions">
            <button mat-stroked-button mat-dialog-close>Cancel</button>
            <button
              mat-flat-button
              color="primary"
              [disabled]="!selectedAdapter()"
              matStepperNext>
              Next
            </button>
          </div>
        </mat-step>

        <!-- Step 2: credentials -->
        <mat-step [completed]="!!credentialsRef">
          <ng-template matStepLabel>Credentials</ng-template>
          @if (loadingCreds()) {
            <div class="state-wrap"><mat-spinner diameter="24" /></div>
          } @else if (credentials().length === 0) {
            <p class="hint">
              No stored credentials yet. Add one in
              <strong>Settings → Cloud Credentials</strong> first, then come back.
            </p>
          } @else {
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Credentials</mat-label>
              <mat-select [(ngModel)]="credentialsRef">
                @for (c of credentials(); track c.oid) {
                  @if (c.providerFamily === selectedAdapter()?.providerFamily) {
                    <mat-option [value]="c.credentialsRef">
                      {{ c.displayName }} · {{ c.credentialsRef }}
                      @if (!c.valid) { <span class="invalid"> (invalid)</span> }
                    </mat-option>
                  }
                }
              </mat-select>
            </mat-form-field>
          }
          <div class="stepper-actions">
            <button mat-stroked-button matStepperPrevious>Back</button>
            <button
              mat-flat-button
              color="primary"
              [disabled]="!credentialsRef"
              matStepperNext>
              Next
            </button>
          </div>
        </mat-step>

        <!-- Step 3: discover + pick targets -->
        <mat-step>
          <ng-template matStepLabel>Discover targets</ng-template>
          @if (selectedAdapter()?.supportsDiscovery) {
            <div class="discover-row">
              <button
                mat-stroked-button
                (click)="runDiscover()"
                [disabled]="discovering()">
                <mat-icon>search</mat-icon>
                {{ discovering() ? 'Discovering…' : 'Discover' }}
              </button>
              @if (discovered().length > 0) {
                <span class="count">{{ discovered().length }} found</span>
              }
            </div>
            @if (discovered().length > 0) {
              <mat-selection-list [(ngModel)]="selectedTargets">
                @for (t of discovered(); track t.nativeId) {
                  <mat-list-option [value]="t">
                    <strong>{{ t.displayName }}</strong>
                    <span class="dim"> · {{ t.nativeStatus }}</span>
                  </mat-list-option>
                }
              </mat-selection-list>
            }
          } @else {
            <p class="hint">
              This adapter does not support automatic discovery. Enter the
              target identifier manually in the JSON config below.
            </p>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Monitor name</mat-label>
              <input matInput [(ngModel)]="manualName" name="manualName" required />
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Config JSON</mat-label>
              <textarea
                matInput
                rows="5"
                [(ngModel)]="manualConfigJson"
                name="manualConfigJson"></textarea>
            </mat-form-field>
          }
          <div class="stepper-actions">
            <button mat-stroked-button matStepperPrevious [disabled]="saving()">
              Back
            </button>
            <button
              mat-flat-button
              color="primary"
              [disabled]="!canSave() || saving()"
              (click)="save()">
              {{ saving() ? 'Saving…' : 'Add selected' }}
            </button>
          </div>
        </mat-step>
      </mat-stepper>
    </mat-dialog-content>
  `,
  styles: [
    `
      .full-width {
        width: 100%;
      }
      .stepper-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 16px;
      }
      .state-wrap {
        display: flex;
        justify-content: center;
        padding: 24px;
      }
      .hint {
        color: var(--vy-text-muted);
        font-size: 13px;
      }
      .invalid {
        color: var(--vy-error);
      }
      .discover-row {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 12px;
      }
      .count {
        color: var(--vy-text-muted);
        font-size: 12px;
      }
      .dim {
        color: var(--vy-text-muted);
      }
    `,
  ],
})
export class AddCloudMonitorDialogComponent implements OnInit {
  private readonly monitorApi = inject(CloudMonitorService);
  private readonly credApi = inject(CloudCredentialService);
  private readonly dialogRef = inject<MatDialogRef<AddCloudMonitorDialogComponent, CloudMonitor | CloudMonitor[] | undefined>>(MatDialogRef);
  private readonly snack = inject(MatSnackBar);

  readonly adapters = signal<AdapterMetadata[]>([]);
  readonly credentials = signal<CloudCredentials[]>([]);
  readonly discovered = signal<DiscoveredCloudTarget[]>([]);
  readonly loadingAdapters = signal(true);
  readonly loadingCreds = signal(true);
  readonly discovering = signal(false);
  readonly saving = signal(false);
  readonly selectedAdapter = signal<AdapterMetadata | undefined>(undefined);

  selectedSlug = '';
  credentialsRef = '';
  selectedTargets: DiscoveredCloudTarget[] = [];
  manualName = '';
  manualConfigJson = '{}';

  ngOnInit(): void {
    this.monitorApi.listAdapters().subscribe({
      next: (list) => {
        this.adapters.set(list);
        this.loadingAdapters.set(false);
      },
      error: () => this.loadingAdapters.set(false),
    });
    this.credApi.list().subscribe({
      next: (list) => {
        this.credentials.set(list);
        this.loadingCreds.set(false);
      },
      error: () => this.loadingCreds.set(false),
    });
  }

  onProviderChange(slug: string): void {
    this.selectedAdapter.set(this.adapters().find((a) => a.providerSlug === slug));
    this.credentialsRef = '';
    this.discovered.set([]);
    this.selectedTargets = [];
  }

  runDiscover(): void {
    const adapter = this.selectedAdapter();
    if (!adapter) return;
    this.discovering.set(true);
    this.monitorApi
      .discover(adapter.providerSlug, this.credentialsRef)
      .subscribe({
        next: (list) => {
          this.discovered.set(list);
          this.discovering.set(false);
          if (list.length === 0) {
            this.snack.open('No targets discovered in this region', 'OK', {
              duration: 3000,
            });
          }
        },
        error: (e) => {
          this.discovering.set(false);
          this.snack.open(
            e?.error?.message ?? 'Discover failed',
            'Dismiss',
            { duration: 5000 },
          );
        },
      });
  }

  canSave(): boolean {
    const adapter = this.selectedAdapter();
    if (!adapter || !this.credentialsRef) return false;
    if (adapter.supportsDiscovery) {
      return this.selectedTargets.length > 0;
    }
    return !!this.manualName.trim();
  }

  save(): void {
    const adapter = this.selectedAdapter();
    if (!adapter || !this.credentialsRef) return;
    this.saving.set(true);

    if (adapter.supportsDiscovery) {
      const creates = this.selectedTargets.map((t) =>
        this.monitorApi.create({
          name: t.nativeId,
          displayName: t.displayName,
          provider: adapter.providerSlug,
          config: t.config,
          credentialsRef: this.credentialsRef,
        }),
      );
      let done = 0;
      let created: CloudMonitor[] = [];
      creates.forEach((obs) =>
        obs.subscribe({
          next: (m) => {
            created.push(m);
            done++;
            if (done === creates.length) this.finish(created);
          },
          error: (e) => {
            done++;
            this.snack.open(
              e?.error?.message ?? 'One target failed',
              'Dismiss',
              { duration: 5000 },
            );
            if (done === creates.length) this.finish(created);
          },
        }),
      );
    } else {
      let parsedConfig: Record<string, unknown> = {};
      try {
        parsedConfig = JSON.parse(this.manualConfigJson || '{}');
      } catch {
        this.saving.set(false);
        this.snack.open('Invalid config JSON', 'Dismiss', { duration: 5000 });
        return;
      }
      this.monitorApi
        .create({
          name: this.manualName.trim(),
          provider: adapter.providerSlug,
          config: parsedConfig,
          credentialsRef: this.credentialsRef,
        })
        .subscribe({
          next: (m) => this.finish([m]),
          error: (e) => {
            this.saving.set(false);
            this.snack.open(
              e?.error?.message ?? 'Create failed',
              'Dismiss',
              { duration: 5000 },
            );
          },
        });
    }
  }

  private finish(created: CloudMonitor[]): void {
    this.saving.set(false);
    if (created.length > 0) {
      this.snack.open(`Added ${created.length} cloud monitor(s)`, 'OK', {
        duration: 3000,
      });
    }
    this.dialogRef.close(created.length === 1 ? created[0] : created);
  }
}
