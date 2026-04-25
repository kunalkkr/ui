import { Component, inject, OnInit, signal } from '@angular/core';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { SeverityBadgeComponent } from '../../../shared/components/severity-badge/severity-badge.component';
import { RelativeTimePipe } from '../../../shared/pipes/relative-time.pipe';
import { AlertsService } from '../services/alerts.service';
import { AlertLog } from '../../../core/models';

@Component({
  selector: 'vy-alert-logs',
  standalone: true,
  imports: [MatTableModule, SeverityBadgeComponent, RelativeTimePipe],
  templateUrl: './alert-logs.component.html',
  styleUrl: './alert-logs.component.scss',
})
export class AlertLogsComponent implements OnInit {
  private readonly alertsService = inject(AlertsService);

  displayedColumns = ['severity', 'ruleType', 'message', 'createdAt'];
  dataSource = new MatTableDataSource<AlertLog>();
  logs = signal<AlertLog[]>([]);

  ngOnInit(): void {
    this.loadData();
  }

  private loadData(): void {
    this.alertsService.getLogs().subscribe(logs => {
      this.logs.set(logs);
      this.dataSource.data = logs;
    });
  }
}
