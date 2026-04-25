import { Component, computed, inject, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthStore } from '../../core/auth/auth.store';
import { LicenseStore } from '../../core/license/license.store';
import { Permission } from '../../core/models/enums.model';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  permission?: Permission;
  adminOnly?: boolean;
  /** True if this route requires an active paid plan to be fully usable. Rendered with lock chip. */
  licensed?: boolean;
}

interface NavSection {
  label: string;
  kind: 'free' | 'paid' | 'plans';
  items: NavItem[];
}

@Component({
  selector: 'vy-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, MatIconModule, MatTooltipModule],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  collapsed = input(false);
  mobileOpen = input(false);
  collapsedChange = output<boolean>();
  mobileClose = output<void>();

  readonly authStore = inject(AuthStore);
  readonly licenseStore = inject(LicenseStore);

  readonly planLabel = computed(() => this.licenseStore.tierConfig().label);
  readonly monitoringUnlocked = computed(() => this.licenseStore.monitoringUnlocked());

  private readonly sections: NavSection[] = [
    {
      label: 'Home',
      kind: 'free',
      items: [
        { label: 'Dashboard', icon: 'dashboard', route: '/dashboard', permission: Permission.DASHBOARD_VIEW },
      ],
    },
    {
      label: 'Cloud',
      kind: 'free',
      items: [
        { label: 'Cloud Accounts', icon: 'cloud', route: '/cloud', permission: Permission.CLOUD_VIEW },
      ],
    },
    {
      label: 'Plans',
      kind: 'plans',
      items: [
        { label: 'My plan', icon: 'diamond', route: '/plans' },
        { label: 'Compare & upgrade', icon: 'trending_up', route: '/plans/compare' },
        { label: 'Invoices', icon: 'receipt_long', route: '/plans/invoices' },
      ],
    },
    {
      label: 'Monitoring',
      kind: 'paid',
      items: [
        { label: 'Agents', icon: 'smart_toy', route: '/agents', permission: Permission.AGENT_VIEW, licensed: true },
        { label: 'Services', icon: 'dns', route: '/monitoring/services', permission: Permission.AGENT_VIEW, licensed: true },
        { label: 'Cloud Monitors', icon: 'cloud_queue', route: '/monitoring/cloud-monitors', permission: Permission.AGENT_VIEW, licensed: true },
        { label: 'Cloud Credentials', icon: 'key', route: '/settings/cloud-credentials', permission: Permission.AGENT_VIEW, licensed: true },
        { label: 'Heartbeats', icon: 'monitor_heart', route: '/monitoring/heartbeats', permission: Permission.AGENT_VIEW, licensed: true },
        { label: 'Incidents', icon: 'report_problem', route: '/monitoring/incidents', permission: Permission.AGENT_VIEW, licensed: true },
        { label: 'On-Call', icon: 'phone_in_talk', route: '/monitoring/oncall', permission: Permission.AGENT_VIEW, licensed: true },
        { label: 'Status Page', icon: 'public', route: '/settings/status-page', permission: Permission.AGENT_VIEW, licensed: true },
      ],
    },
    {
      label: 'Operations',
      kind: 'free',
      items: [
        { label: 'Alerts', icon: 'notifications', route: '/alerts', permission: Permission.ALERT_VIEW },
        { label: 'Billing', icon: 'payments', route: '/billing', permission: Permission.BILLING_VIEW_SUMMARY },
        { label: 'Security', icon: 'security', route: '/security', permission: Permission.SECURITY_VIEW_FINDINGS },
        { label: 'SEO & Web', icon: 'language', route: '/seo', permission: Permission.SEO_VIEW },
        { label: 'Reports', icon: 'description', route: '/reports', permission: Permission.REPORT_VIEW },
      ],
    },
    {
      label: 'Admin',
      kind: 'free',
      items: [
        { label: 'Users & Roles', icon: 'group', route: '/users', permission: Permission.USER_VIEW },
        { label: 'Settings', icon: 'settings', route: '/settings/license' },
      ],
    },
  ];

  readonly visibleSections = computed<NavSection[]>(() => {
    return this.sections.map(section => ({
      ...section,
      items: section.items.filter(item => {
        if (item.adminOnly) return this.authStore.isAdmin();
        if (item.permission) return this.authStore.hasPermission(item.permission);
        return true;
      }),
    })).filter(s => s.items.length > 0);
  });
}
