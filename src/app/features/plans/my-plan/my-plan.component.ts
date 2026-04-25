import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { LicenseStore } from '../../../core/license/license.store';
import { AgentsService } from '../../agents/services/agents.service';
import { LicenseSeatResponse } from '../../../core/models/agent.model';
import { formatLimit } from '../../../core/models/plan.model';
import { SavingsHeroComponent } from '../../../shared/components/savings-hero/savings-hero.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { CopyFieldComponent } from '../../../shared/components/copy-field/copy-field.component';

@Component({
  selector: 'vy-my-plan',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterLink,
    MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule,
    MatProgressBarModule, MatSnackBarModule, MatTooltipModule,
    SavingsHeroComponent, CopyFieldComponent,
  ],
  templateUrl: './my-plan.component.html',
  styleUrl: './my-plan.component.scss',
})
export class MyPlanComponent implements OnInit {
  readonly licenseStore = inject(LicenseStore);
  private readonly agentsService = inject(AgentsService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  seats = signal<LicenseSeatResponse[]>([]);
  loadingSeats = signal(false);

  licenseKeyInput = '';
  activating = signal(false);

  readonly cfg = computed(() => this.licenseStore.tierConfig());
  readonly tier = computed(() => this.licenseStore.tier());
  readonly license = computed(() => this.licenseStore.license());
  readonly hasRealLicense = computed(() => !!this.licenseStore.license());

  readonly usedSeats = computed(() => this.licenseStore.usedSeats());
  readonly maxSeats = computed(() => this.licenseStore.maxSeats());
  readonly seatPct = computed(() => {
    const max = this.maxSeats();
    if (!max) return 0;
    return Math.min(100, (this.usedSeats() / max) * 100);
  });

  readonly agentsLimitLabel = computed(() => formatLimit(this.cfg().limits.maxAgents));
  readonly servicesLimitLabel = computed(() => formatLimit(this.cfg().limits.maxServices));
  readonly statusPagesLabel = computed(() => formatLimit(this.cfg().limits.statusPages));

  readonly retentionLabel = computed(() => {
    const d = this.cfg().limits.metricRetentionDays;
    if (d >= 365) return `${Math.round(d / 365)}-year`;
    if (d >= 30) return `${Math.round(d / 30)}-month`;
    return `${d}-day`;
  });

  readonly featureBullets = computed<{ icon: string; label: string; included: boolean }[]>(() => {
    const f = this.cfg().features;
    return [
      { icon: 'local_police', label: 'Incidents & postmortems', included: f.incidents },
      { icon: 'mail', label: 'Email alerts', included: f.emailAlerts },
      { icon: 'chat', label: 'Slack / PagerDuty / webhooks', included: f.integrations },
      { icon: 'schedule', label: 'On-call schedules', included: f.onCall },
      { icon: 'psychology', label: 'AI root-cause analysis', included: f.aiRca },
      { icon: 'auto_fix_high', label: 'Auto-healing runbooks', included: f.autoHealing },
      { icon: 'verified_user', label: 'CIS / NIST compliance scans', included: f.compliance },
      { icon: 'lock', label: 'SSO / SAML / SCIM', included: f.sso },
    ];
  });

  ngOnInit(): void {
    this.licenseStore.load();
    this.loadSeats();
  }

  private loadSeats(): void {
    if (!this.hasRealLicense()) return;
    this.loadingSeats.set(true);
    this.agentsService.getLicenseSeats().subscribe({
      next: s => { this.seats.set(s); this.loadingSeats.set(false); },
      error: () => this.loadingSeats.set(false),
    });
  }

  activate(): void {
    if (!this.licenseKeyInput.trim()) return;
    this.activating.set(true);
    this.agentsService.activateLicense({ licenseKey: this.licenseKeyInput.trim() }).subscribe({
      next: () => {
        this.activating.set(false);
        this.licenseKeyInput = '';
        this.licenseStore.refresh();
        this.loadSeats();
        this.snackBar.open('License activated', 'Close', { duration: 2500 });
      },
      error: () => {
        this.activating.set(false);
        this.snackBar.open('Invalid license key', 'Close', { duration: 4000 });
      },
    });
  }

  releaseSeat(seat: LicenseSeatResponse): void {
    this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Release seat',
        message: `Release the seat held by ${seat.hostname || seat.agentLabel}? The agent will need to re-register.`,
        confirmLabel: 'Release',
        warn: true,
      },
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.agentsService.releaseSeat(seat.oid).subscribe({
        next: () => {
          this.licenseStore.refresh();
          this.loadSeats();
          this.snackBar.open('Seat released', 'Close', { duration: 2000 });
        },
        error: () => this.snackBar.open('Failed to release seat', 'Close', { duration: 3000 }),
      });
    });
  }

  goToCompare(): void { this.router.navigate(['/plans/compare']); }

  startTrial(): void {
    this.router.navigate(['/contact'], { queryParams: { topic: 'trial' } });
  }
}
