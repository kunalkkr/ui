import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { TokenService } from '../../../core/token/token.service';
import { SaPermission } from '../../../core/models/enums.model';

export interface CommandEntry {
  label: string;
  icon?: string;
  route?: string;
  action?: () => void;
  group: string;
  keywords?: string;
  saPermission?: SaPermission;
}

@Component({
  selector: 'vy-command-palette',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  templateUrl: './command-palette.component.html',
  styleUrl: './command-palette.component.scss',
})
export class CommandPaletteComponent {
  private readonly router = inject(Router);
  private readonly tokenService = inject(TokenService);

  open = signal(false);
  query = '';
  activeKey = signal<string>('');

  private readonly allCommands: CommandEntry[] = [
    // Overview
    { label: 'Dashboard', icon: 'dashboard', route: '/superadmin/dashboard', group: 'Overview', saPermission: SaPermission.SA_DASHBOARD_VIEW },
    // Platform
    { label: 'Tenants', icon: 'business', route: '/superadmin/tenants', group: 'Platform', saPermission: SaPermission.SA_TENANT_VIEW },
    { label: 'Agents', icon: 'smart_toy', route: '/superadmin/agents', group: 'Platform', saPermission: SaPermission.SA_AGENT_VIEW },
    // Revenue
    { label: 'Licenses & Plans', icon: 'vpn_key', route: '/superadmin/licenses', group: 'Revenue', saPermission: SaPermission.SA_LICENSE_VIEW },
    { label: 'Cost Analytics', icon: 'analytics', route: '/superadmin/cost-analytics', group: 'Revenue', saPermission: SaPermission.SA_COST_VIEW },
    // Governance
    { label: 'Audit Logs', icon: 'history', route: '/superadmin/audit-logs', group: 'Governance', saPermission: SaPermission.SA_AUDIT_VIEW },
    { label: 'Announcements', icon: 'campaign', route: '/superadmin/announcements', group: 'Governance', saPermission: SaPermission.SA_ANNOUNCEMENT_VIEW },
    // Admin
    { label: 'Admin Users', icon: 'admin_panel_settings', route: '/superadmin/admins', group: 'Admin', saPermission: SaPermission.SA_ADMIN_VIEW },
    { label: 'My Profile', icon: 'person', route: '/superadmin/profile', group: 'Admin' },
    // Actions
    { label: 'Create license', icon: 'add_circle', route: '/superadmin/licenses', group: 'Actions', keywords: 'new issue key', saPermission: SaPermission.SA_LICENSE_CREATE },
    { label: 'Create announcement', icon: 'campaign', route: '/superadmin/announcements', group: 'Actions', keywords: 'notify broadcast', saPermission: SaPermission.SA_ANNOUNCEMENT_CREATE },
    { label: 'Invite admin', icon: 'person_add', route: '/superadmin/admins', group: 'Actions', keywords: 'user member', saPermission: SaPermission.SA_ADMIN_CREATE },
  ];

  private readonly permitted = computed(() =>
    this.allCommands.filter(c => !c.saPermission || this.tokenService.hasSAPermission(c.saPermission))
  );

  filtered = computed(() => {
    const q = this.query.trim().toLowerCase();
    if (!q) return this.permitted();
    return this.permitted().filter(c =>
      c.label.toLowerCase().includes(q) ||
      c.group.toLowerCase().includes(q) ||
      (c.keywords ?? '').toLowerCase().includes(q)
    );
  });

  grouped = computed(() => {
    const map = new Map<string, CommandEntry[]>();
    for (const item of this.filtered()) {
      if (!map.has(item.group)) map.set(item.group, []);
      map.get(item.group)!.push(item);
    }
    return Array.from(map, ([name, items]) => ({ name, items }));
  });

  show(): void { this.open.set(true); this.query = ''; this.activeKey.set(''); }
  close(): void { this.open.set(false); }
  toggle(): void { this.open() ? this.close() : this.show(); }

  onQuery(_value: string): void {
    const first = this.filtered()[0];
    if (first) this.activeKey.set(first.label);
  }

  setActive(group: { name: string }, item: CommandEntry): void {
    this.activeKey.set(item.label);
  }

  isActive(_group: { name: string }, item: CommandEntry): boolean {
    return this.activeKey() === item.label;
  }

  run(cmd: CommandEntry): void {
    this.close();
    if (cmd.action) cmd.action();
    else if (cmd.route) this.router.navigate([cmd.route]);
  }

  @HostListener('window:keydown', ['$event'])
  onKey(event: KeyboardEvent): void {
    const isCmdK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
    if (isCmdK) { event.preventDefault(); this.toggle(); return; }
    if (!this.open()) return;
    if (event.key === 'Escape') { event.preventDefault(); this.close(); return; }
    if (event.key === 'Enter') {
      const active = this.filtered().find(c => c.label === this.activeKey()) ?? this.filtered()[0];
      if (active) { event.preventDefault(); this.run(active); }
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const items = this.filtered();
      if (items.length === 0) return;
      const idx = Math.max(0, items.findIndex(c => c.label === this.activeKey()));
      const next = event.key === 'ArrowDown'
        ? (idx + 1) % items.length
        : (idx - 1 + items.length) % items.length;
      this.activeKey.set(items[next].label);
    }
  }
}
