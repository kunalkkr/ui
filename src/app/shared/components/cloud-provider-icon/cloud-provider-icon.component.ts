import { Component, input, computed } from '@angular/core';

@Component({
  selector: 'vy-cloud-provider-icon',
  standalone: true,
  templateUrl: './cloud-provider-icon.component.html',
  styleUrl: './cloud-provider-icon.component.scss',
})
export class CloudProviderIconComponent {
  provider = input.required<string>();

  private readonly config: Record<string, { label: string; color: string }> = {
    AWS: { label: 'AWS', color: '#ff9900' },
    AZURE: { label: 'AZ', color: '#0078d4' },
    GCP: { label: 'GCP', color: '#4285f4' },
  };

  providerLabel = computed(() => this.config[this.provider()]?.label ?? this.provider());
  providerColor = computed(() => this.config[this.provider()]?.color ?? 'var(--vy-text-secondary)');
}
