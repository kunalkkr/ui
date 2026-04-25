import { Component, inject } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { AlertRulesComponent } from './alert-rules/alert-rules.component';
import { AlertLogsComponent } from './alert-logs/alert-logs.component';
import { SmtpConfigDialogComponent } from './smtp-config-dialog/smtp-config-dialog.component';

@Component({
  selector: 'vy-alerts-page',
  standalone: true,
  imports: [MatTabsModule, MatButtonModule, MatIconModule, PageHeaderComponent, AlertRulesComponent, AlertLogsComponent],
  templateUrl: './alerts-page.component.html',
  styleUrl: './alerts-page.component.scss',
})
export class AlertsPageComponent {
  private readonly dialog = inject(MatDialog);

  openSmtpDialog(): void {
    this.dialog.open(SmtpConfigDialogComponent, { width: '500px' });
  }
}
