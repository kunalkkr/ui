import { Component, OnInit, inject, signal } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { AgentsService } from '../services/agents.service';
import { LicenseResponse, LicenseSeatResponse } from '../../../core/models';

@Component({
  selector: 'vy-license-dashboard',
  standalone: true,
  imports: [
    MatTableModule, MatButtonModule, MatIconModule, MatInputModule, MatFormFieldModule,
    MatProgressBarModule, MatSnackBarModule, MatTooltipModule, FormsModule, DatePipe,
    PageHeaderComponent, StatusBadgeComponent,
  ],
  templateUrl: './license-dashboard.component.html',
  styleUrl: './license-dashboard.component.scss',
})
export class LicenseDashboardComponent implements OnInit {
  private readonly agentsService = inject(AgentsService);
  private readonly snackBar = inject(MatSnackBar);

  license = signal<LicenseResponse | null>(null);
  seats = signal<LicenseSeatResponse[]>([]);
  licenseKey = '';
  activating = signal(false);
  noLicense = signal(false);
  seatColumns = ['agentLabel', 'hostname', 'ipAddress', 'hardwareFingerprint', 'claimedAt', 'lastHeartbeatAt', 'actions'];

  ngOnInit(): void { this.loadLicense(); }

  loadLicense(): void {
    this.agentsService.getLicense().subscribe({
      next: l => { this.license.set(l); this.loadSeats(); },
      error: () => this.noLicense.set(true),
    });
  }

  loadSeats(): void {
    this.agentsService.getLicenseSeats().subscribe({
      next: s => this.seats.set(s),
      error: () => this.seats.set([]),
    });
  }

  activate(): void {
    if (!this.licenseKey.trim()) return;
    this.activating.set(true);
    this.agentsService.activateLicense({ licenseKey: this.licenseKey.trim() }).subscribe({
      next: l => {
        this.license.set(l);
        this.noLicense.set(false);
        this.activating.set(false);
        this.licenseKey = '';
        this.snackBar.open('License activated successfully', '', { duration: 3000 });
        this.loadSeats();
      },
      error: () => { this.activating.set(false); this.snackBar.open('Invalid license key', '', { duration: 3000 }); },
    });
  }

  releaseSeat(seatId: string): void {
    if (!confirm('Release this seat? The agent will need to re-register.')) return;
    this.agentsService.releaseSeat(seatId).subscribe({
      next: () => {
        this.loadLicense();
        this.snackBar.open('Seat released', '', { duration: 2000 });
      },
      error: () => this.snackBar.open('Failed to release seat', '', { duration: 3000 }),
    });
  }

  copyKey(key: string): void {
    navigator.clipboard.writeText(key);
    this.snackBar.open('License key copied', '', { duration: 1500 });
  }

  get seatPercentage(): number {
    const l = this.license();
    return l ? (l.usedSeats / l.maxSeats) * 100 : 0;
  }
}