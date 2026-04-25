import { Component, inject, OnInit, signal } from '@angular/core';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDialog } from '@angular/material/dialog';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { RelativeTimePipe } from '../../../shared/pipes/relative-time.pipe';
import { AlertsService } from '../services/alerts.service';
import { ToastService } from '../../../core/services/toast.service';
import { AlertRule } from '../../../core/models';
import { CreateRuleDialogComponent } from '../create-rule-dialog/create-rule-dialog.component';

@Component({
  selector: 'vy-alert-rules',
  standalone: true,
  imports: [
    MatTableModule, MatButtonModule, MatIconModule, MatSlideToggleModule,
    EmptyStateComponent, RelativeTimePipe,
  ],
  templateUrl: './alert-rules.component.html',
  styleUrl: './alert-rules.component.scss',
})
export class AlertRulesComponent implements OnInit {
  private readonly alertsService = inject(AlertsService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);

  displayedColumns = ['ruleType', 'conditionJson', 'enabled', 'createdAt'];
  dataSource = new MatTableDataSource<AlertRule>();
  rules = signal<AlertRule[]>([]);
  loading = signal(true);

  ngOnInit(): void {
    this.loadData();
  }

  openCreateDialog(): void {
    this.dialog.open(CreateRuleDialogComponent, { width: '500px' }).afterClosed().subscribe(result => {
      if (result) this.loadData();
    });
  }

  formatCondition(conditionJson: Record<string, unknown>): string {
    if (!conditionJson || Object.keys(conditionJson).length === 0) return '-';
    return Object.entries(conditionJson)
      .map(([key, value]) => `${key}: ${value}`)
      .join(', ');
  }

  private loadData(): void {
    this.loading.set(true);
    this.alertsService.getRules().subscribe({
      next: rules => {
        this.rules.set(rules);
        this.dataSource.data = rules;
        this.loading.set(false);
      },
      error: () => { this.toast.error('Failed to load alert rules'); this.loading.set(false); },
    });
  }
}
