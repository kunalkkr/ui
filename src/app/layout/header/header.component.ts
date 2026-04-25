import { Component, computed, inject, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthStore } from '../../core/auth/auth.store';
import { AuthService } from '../../core/auth/auth.service';
import { LicenseStore } from '../../core/license/license.store';
import { ThemeService } from '../../core/services/theme.service';
import { TokenService } from '../../core/token/token.service';

@Component({
  selector: 'vy-header',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, MatButtonModule, MatMenuModule, MatDividerModule, MatTooltipModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  sidebarCollapsed = input(false);
  toggleSidebar = output<void>();

  readonly authStore = inject(AuthStore);
  readonly themeService = inject(ThemeService);
  readonly licenseStore = inject(LicenseStore);
  private readonly authService = inject(AuthService);
  private readonly tokenService = inject(TokenService);
  private readonly router = inject(Router);

  readonly showSeatPill = computed(() => this.licenseStore.hasLicense());
  readonly seatPillText = computed(() => {
    const used = this.licenseStore.usedSeats();
    const max = this.licenseStore.maxSeats();
    const days = this.licenseStore.daysUntilExpiry();
    if (this.licenseStore.isExpired()) return `${used}/${max} · expired`;
    if (days != null && days >= 0) return `${used}/${max} · ${days}d`;
    return `${used}/${max}`;
  });
  readonly seatPillTone = computed(() => {
    if (this.licenseStore.isExpired() || this.licenseStore.isRevoked()) return 'danger';
    if (this.licenseStore.atCap()) return 'danger';
    if (this.licenseStore.nearCap() || this.licenseStore.nearExpiry()) return 'warn';
    return 'ok';
  });

  readonly userInitials = computed(() => {
    const email = this.authStore.email() ?? '';
    const at = email.indexOf('@');
    const local = at >= 0 ? email.slice(0, at) : email;
    const parts = local.split(/[._-]/).filter(Boolean);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  });

  onLogout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.authStore.clearAuth();
        this.router.navigate(['/auth/login']);
      },
      error: () => {
        this.tokenService.clearTokens();
        this.authStore.clearAuth();
        this.router.navigate(['/auth/login']);
      },
    });
  }
}
