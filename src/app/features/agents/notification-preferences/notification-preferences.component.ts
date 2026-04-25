import { Component, OnInit, inject, signal } from '@angular/core';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { FormsModule } from '@angular/forms';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { AgentsService } from '../services/agents.service';
import { NotificationPreferenceResponse } from '../../../core/models';

@Component({
  selector: 'vy-notification-preferences',
  standalone: true,
  imports: [
    MatSlideToggleModule, MatInputModule, MatFormFieldModule, MatSelectModule,
    MatButtonModule, MatSnackBarModule, FormsModule, PageHeaderComponent,
  ],
  templateUrl: './notification-preferences.component.html',
  styleUrl: './notification-preferences.component.scss',
})
export class NotificationPreferencesComponent implements OnInit {
  private readonly agentsService = inject(AgentsService);
  private readonly snackBar = inject(MatSnackBar);

  preferences = signal<NotificationPreferenceResponse[]>([]);
  alertTypes = ['LICENSE_EXPIRY', 'ANOMALY_CRITICAL', 'ANOMALY_WARNING', 'OOM_PREDICTION', 'INCIDENT_CRITICAL'];
  hours = Array.from({ length: 24 }, (_, i) => i);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.agentsService.getNotificationPreferences().subscribe(d => this.preferences.set(d));
  }

  getPref(alertType: string): NotificationPreferenceResponse | undefined {
    return this.preferences().find(p => p.alertType === alertType);
  }

  toggle(alertType: string, field: 'emailEnabled' | 'whatsappEnabled' | 'dashboardEnabled', value: boolean): void {
    this.agentsService.updateNotificationPreference(alertType, { [field]: value }).subscribe({
      next: () => { this.load(); this.snackBar.open('Preference updated', '', { duration: 2000 }); },
    });
  }

  formatAlertType(type: string): string {
    return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }
}
