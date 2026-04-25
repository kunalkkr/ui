import { Component, HostListener, ViewChild, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TokenService } from '../../../core/token/token.service';
import { SuperAdminAuthService } from '../services/super-admin-auth.service';
import { SuperAdminService } from '../services/super-admin.service';
import { SA_ROLE_LABELS, SaPermission } from '../../../core/models/enums.model';
import { CommandPaletteComponent } from '../../../shared/components/command-palette/command-palette.component';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  saPermission: SaPermission;
  badge?: string;
}
interface NavSection { label: string; items: NavItem[]; }

@Component({
  selector: 'vy-super-admin-layout',
  standalone: true,
  imports: [
    CommonModule, RouterOutlet, RouterLink, RouterLinkActive,
    MatIconModule, MatTooltipModule, MatButtonModule, MatMenuModule, MatDividerModule,
    CommandPaletteComponent,
  ],
  templateUrl: './super-admin-layout.component.html',
  styleUrl: './super-admin-layout.component.scss',
})
export class SuperAdminLayoutComponent {
  readonly tokenService = inject(TokenService);
  private readonly authService = inject(SuperAdminAuthService);
  private readonly saService = inject(SuperAdminService);
  private readonly router = inject(Router);

  @ViewChild(CommandPaletteComponent) cmdk?: CommandPaletteComponent;

  collapsed = signal(false);
  mobileOpen = signal(false);

  private readonly MOBILE_BREAKPOINT = 768;

  private readonly sections: NavSection[] = [
    {
      label: 'Overview',
      items: [
        { label: 'Dashboard', icon: 'dashboard', route: '/superadmin/dashboard', saPermission: SaPermission.SA_DASHBOARD_VIEW },
      ],
    },
    {
      label: 'Platform',
      items: [
        { label: 'Tenants', icon: 'business', route: '/superadmin/tenants', saPermission: SaPermission.SA_TENANT_VIEW },
        { label: 'Agent fleet', icon: 'smart_toy', route: '/superadmin/agents', saPermission: SaPermission.SA_AGENT_VIEW },
      ],
    },
    {
      label: 'Revenue',
      items: [
        { label: 'Licenses & Plans', icon: 'vpn_key', route: '/superadmin/licenses', saPermission: SaPermission.SA_LICENSE_VIEW },
        { label: 'Invoicing', icon: 'receipt_long', route: '/superadmin/invoicing', saPermission: SaPermission.SA_INVOICE_VIEW },
        { label: 'Billing Config', icon: 'settings', route: '/superadmin/invoicing/config', saPermission: SaPermission.SA_BILLING_CONFIG_VIEW },
        { label: 'Cost Analytics', icon: 'analytics', route: '/superadmin/cost-analytics', saPermission: SaPermission.SA_COST_VIEW },
      ],
    },
    {
      label: 'Governance',
      items: [
        { label: 'Audit Logs', icon: 'history', route: '/superadmin/audit-logs', saPermission: SaPermission.SA_AUDIT_VIEW },
        { label: 'Announcements', icon: 'campaign', route: '/superadmin/announcements', saPermission: SaPermission.SA_ANNOUNCEMENT_VIEW },
      ],
    },
    {
      label: 'Admin',
      items: [
        { label: 'Admin Users', icon: 'admin_panel_settings', route: '/superadmin/admins', saPermission: SaPermission.SA_ADMIN_VIEW },
      ],
    },
  ];

  get visibleSections(): NavSection[] {
    return this.sections
      .map(s => ({ ...s, items: s.items.filter(i => this.tokenService.hasSAPermission(i.saPermission)) }))
      .filter(s => s.items.length > 0);
  }

  mainMargin = computed(() => {
    if (this.isMobile) return '0';
    return this.collapsed() ? 'var(--vy-sidebar-collapsed-width)' : 'var(--vy-sidebar-width)';
  });

  get isMobile(): boolean {
    return typeof window !== 'undefined' && window.innerWidth <= this.MOBILE_BREAKPOINT;
  }

  get impersonating(): boolean {
    return !!this.tokenService.getImpersonateTenant();
  }

  get impersonatingTenantId(): string {
    return this.tokenService.getImpersonateTenant() ?? '';
  }

  get saRoleLabel(): string {
    return SA_ROLE_LABELS[this.tokenService.getSARole() ?? 0] ?? 'Owner';
  }

  get userEmail(): string {
    return this.tokenService.getEmail() ?? '';
  }

  get userInitials(): string {
    const email = this.userEmail;
    if (!email) return 'SA';
    const at = email.indexOf('@');
    const local = at >= 0 ? email.slice(0, at) : email;
    const parts = local.split(/[._-]/).filter(Boolean);
    if (parts.length === 0) return 'SA';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  @HostListener('window:resize')
  onResize(): void {
    if (!this.isMobile) this.mobileOpen.set(false);
  }

  toggleSidebar(): void {
    if (this.isMobile) this.mobileOpen.set(!this.mobileOpen());
    else this.collapsed.set(!this.collapsed());
  }

  closeMobileMenu(): void { this.mobileOpen.set(false); }

  openCmdk(): void { this.cmdk?.show(); }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/auth/superadmin/login']);
  }

  exitImpersonation(): void {
    const tenantId = this.tokenService.getImpersonateTenant();
    if (tenantId) this.saService.endImpersonation().subscribe();
    this.tokenService.clearImpersonation();
    this.router.navigate(['/superadmin/tenants']);
  }
}
