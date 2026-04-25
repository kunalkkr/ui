import { Component, OnInit, inject, signal } from '@angular/core';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatChipsModule } from '@angular/material/chips';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { FormsModule } from '@angular/forms';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { AgentsService } from '../services/agents.service';
import { AWS_REGIONS } from '../../../core/models';

@Component({
  selector: 'vy-data-residency-settings',
  standalone: true,
  imports: [MatSlideToggleModule, MatChipsModule, MatButtonModule, MatIconModule, MatSnackBarModule, FormsModule, PageHeaderComponent],
  templateUrl: './data-residency-settings.component.html',
  styleUrl: './data-residency-settings.component.scss',
})
export class DataResidencySettingsComponent implements OnInit {
  private readonly agentsService = inject(AgentsService);
  private readonly snackBar = inject(MatSnackBar);

  enforce = signal(false);
  selectedRegions = signal<string[]>([]);
  allRegions = AWS_REGIONS;
  saving = signal(false);

  ngOnInit(): void {
    // Load current settings via any agent's data residency or tenant settings
    // For now, we'll just initialize with defaults
  }

  toggleRegion(region: string): void {
    this.selectedRegions.update(regions => {
      if (regions.includes(region)) return regions.filter(r => r !== region);
      return [...regions, region];
    });
  }

  isSelected(region: string): boolean {
    return this.selectedRegions().includes(region);
  }

  save(): void {
    this.saving.set(true);
    this.agentsService.updateDataResidency({
      enforceDataResidency: this.enforce(),
      allowedRegions: this.selectedRegions(),
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.snackBar.open('Data residency settings saved', '', { duration: 3000 });
      },
      error: () => this.saving.set(false),
    });
  }
}
