import { Component, signal, HostListener, inject, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { filter } from 'rxjs/operators';
import { SidebarComponent } from './sidebar/sidebar.component';
import { HeaderComponent } from './header/header.component';
import { TokenService } from '../core/token/token.service';
import { LicenseStore } from '../core/license/license.store';
import { LicenseLockViewComponent } from '../shared/components/license-lock-view/license-lock-view.component';

interface LicenseBanner { tone: 'warn' | 'danger'; text: string; cta: string; }

@Component({
  selector: 'vy-layout',
  standalone: true,
  imports: [
    CommonModule, RouterOutlet,
    SidebarComponent, HeaderComponent, MatButtonModule, MatIconModule,
    LicenseLockViewComponent,
  ],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.scss',
})
export class LayoutComponent {
  private readonly tokenService = inject(TokenService);
  private readonly licenseStore = inject(LicenseStore);
  private readonly router = inject(Router);

  sidebarCollapsed = signal(false);
  mobileMenuOpen = signal(false);

  /** True when the current route is marked `data.licensed = true`. */
  currentRouteLicensed = signal(false);

  readonly isImpersonating = computed(() => this.tokenService.isSuperAdmin() && !!this.tokenService.getImpersonateTenant());
  readonly impersonatingTenantId = computed(() => this.tokenService.getImpersonateTenant() ?? '');

  /** Show license-lock-view in content area when route is licensed and license doesn't unlock it. */
  readonly shouldLock = computed(() =>
    this.currentRouteLicensed() &&
    !this.licenseStore.monitoringUnlocked() &&
    !this.licenseStore.monitoringReadOnly()
  );

  readonly licenseBanner = computed<LicenseBanner | null>(() => {
    const s = this.licenseStore;
    if (s.isRevoked()) return { tone: 'danger', text: 'License revoked. Contact support to discuss restoration.', cta: 'Contact' };
    if (s.isExpired()) {
      const d = s.daysUntilExpiry();
      const ago = d != null && d < 0 ? `${-d} days ago` : 'recently';
      return { tone: 'danger', text: `License expired ${ago}. Monitoring is read-only. Commands, auto-recovery and new agent registration are blocked until renewed.`, cta: 'Renew' };
    }
    if (s.atCap()) return { tone: 'warn', text: `Seat cap reached (${s.usedSeats()}/${s.maxSeats()}). New agents cannot register until a seat is released or seats are added.`, cta: 'Upgrade' };
    if (s.nearCap()) return { tone: 'warn', text: `You've used ${s.usedSeats()} of ${s.maxSeats()} seats. Consider upgrading before you hit the cap.`, cta: 'Upgrade' };
    if (s.nearExpiry()) {
      const d = s.daysUntilExpiry() ?? 0;
      return { tone: 'warn', text: `License expires in ${d} days. Renew now to avoid an interruption.`, cta: 'Renew' };
    }
    return null;
  });

  constructor() {
    // Watch route changes and pick up `data.licensed` flag on deepest child.
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(() => this.updateLicensedFlag());
    this.updateLicensedFlag();
  }

  private updateLicensedFlag(): void {
    // Walk the full activated tree and check every `data.licensed` — any truthy
    // flag up the chain means this route is licensed.
    let route: any = this.router.routerState.snapshot.root;
    let licensed = false;
    while (route) {
      if (route.data?.['licensed'] === true) { licensed = true; break; }
      route = route.firstChild;
    }
    this.currentRouteLicensed.set(licensed);
  }

  exitImpersonation(): void {
    this.tokenService.clearImpersonation();
    this.licenseStore.clear();
    this.router.navigate(['/superadmin/tenants']);
  }

  handleBannerCta(): void {
    const b = this.licenseBanner();
    if (!b) return;
    if (b.cta === 'Contact') this.router.navigate(['/contact'], { queryParams: { topic: 'license' } });
    else this.router.navigate(['/plans/compare']);
  }

  private readonly MOBILE_BREAKPOINT = 768;

  get isMobile(): boolean {
    return typeof window !== 'undefined' && window.innerWidth <= this.MOBILE_BREAKPOINT;
  }

  @HostListener('window:resize')
  onResize(): void {
    if (!this.isMobile) this.mobileMenuOpen.set(false);
  }

  toggleSidebar(): void {
    if (this.isMobile) this.mobileMenuOpen.set(!this.mobileMenuOpen());
    else this.sidebarCollapsed.set(!this.sidebarCollapsed());
  }

  closeMobileMenu(): void { this.mobileMenuOpen.set(false); }
}
