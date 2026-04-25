import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SuperAdminService } from '../services/super-admin.service';
import { PlatformDashboard } from '../../../core/models/super-admin.model';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';

@Component({
  selector: 'vy-super-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule, RouterLink,
    MatButtonModule, MatIconModule, MatProgressBarModule, MatProgressSpinnerModule,
    KpiCardComponent, PageHeaderComponent,
  ],
  templateUrl: './super-admin-dashboard.component.html',
  styleUrl: './super-admin-dashboard.component.scss',
})
export class SuperAdminDashboardComponent implements OnInit {
  private readonly service = inject(SuperAdminService);

  data = signal<PlatformDashboard | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);

  readonly tenantHealth = computed(() => {
    const d = this.data();
    if (!d || d.totalTenants === 0) return 0;
    return Math.round((d.activeTenants / d.totalTenants) * 100);
  });

  readonly agentHealth = computed(() => {
    const d = this.data();
    if (!d || d.totalAgents === 0) return 0;
    return Math.round((d.onlineAgents / d.totalAgents) * 100);
  });

  readonly seatUtilization = computed(() => {
    const d = this.data();
    const total = d ? d.totalSeatsUsed + d.totalSeatsAvailable : 0;
    if (!d || total === 0) return 0;
    return Math.round((d.totalSeatsUsed / total) * 100);
  });

  readonly licenseActivation = computed(() => {
    const d = this.data();
    if (!d || d.totalLicenses === 0) return 0;
    return Math.round((d.activeLicenses / d.totalLicenses) * 100);
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.getDashboard().subscribe({
      next: d => { this.data.set(d); this.loading.set(false); },
      error: () => { this.error.set('Unable to load platform overview'); this.loading.set(false); },
    });
  }
}
