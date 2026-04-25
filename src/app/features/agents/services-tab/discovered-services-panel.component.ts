import { Component, OnInit, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';

import { DiscoveredServicesService } from '../../../core/services/discovered-services.service';
import { DiscoveredService } from '../../../core/models';

/**
 * Phase 11 Session 5.5 — panel on the Services tab that surfaces
 * long-running processes the agent scanner discovered but that haven't
 * yet been promoted to monitored_services rows. The operator can
 * dismiss noisy rows; the adoption flow (promoting a discovered row
 * into a monitored service) arrives in a follow-up session.
 *
 * Collapses itself when the list is empty so the Services tab layout
 * stays clean for agents that have nothing discovered.
 */
@Component({
  selector: 'vy-discovered-services-panel',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule],
  template: `
    <section class="panel">
      @if (entries().length === 0) {
        <div class="empty">
          <mat-icon>radar</mat-icon>
          <div>No services discovered on this host yet.</div>
          <div style="margin-top: 6px; font-size: 11px;">The agent scans for long-running processes every few minutes — check back soon.</div>
        </div>
      } @else {
        <header class="panel__header">
          <mat-icon>radar</mat-icon>
          <div>
            <strong>Discovered services</strong>
            <span class="dim">{{ entries().length }} processes seen on this host</span>
          </div>
          <button mat-icon-button (click)="refresh()" matTooltip="Refresh">
            <mat-icon>refresh</mat-icon>
          </button>
        </header>


        <ul class="list">
          @for (e of entries(); track e.oid) {
            <li>
              <div class="row">
                <span class="tag" [class.tag--unknown]="e.classification === 'UNKNOWN'">
                  {{ e.classification }}
                </span>
                @if (isDockerEntry(e)) {
                  <span class="docker-badge" title="Discovered via Docker">🐳</span>
                }
                <strong>{{ e.systemdUnit ?? shortBinary(e.binaryPath) ?? ('pid ' + e.pid) }}</strong>
                <span class="port-badge" *ngFor="let p of getPorts(e)">:{{ p }}</span>
                @if (e.runAsUser) { <span class="dim">as {{ e.runAsUser }}</span> }
              </div>
              @if (e.cmdline) {
                <pre class="cmdline">{{ e.cmdline }}</pre>
              }
              <div class="actions">
                @if (!e.adoptedServiceId) {
                  <button mat-flat-button color="primary" (click)="adopt(e)">
                    <mat-icon>add_circle</mat-icon> Adopt as monitor
                  </button>
                } @else {
                  <span class="adopted-tag">Adopted</span>
                }
                <button mat-button (click)="dismiss(e)">
                  <mat-icon>close</mat-icon> Dismiss
                </button>
              </div>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: [`
    :host { display: block; }
    .panel {
      border: 1px solid var(--vy-border);
      border-radius: 12px;
      background: var(--vy-bg-surface);
      overflow: hidden;
    }
    .panel__header {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 16px;
      border-bottom: 1px solid var(--vy-border);
      background: var(--vy-bg-elevated);
    }
    .panel__header mat-icon { color: var(--vy-primary); }
    .panel__header > div { display: flex; flex-direction: column; min-width: 0; }
    .panel__header strong { color: var(--vy-text-primary); font-size: 13px; }
    .panel__header button { margin-left: auto; color: var(--vy-text-secondary); }
    .dim { color: var(--vy-text-muted); font-size: 11px; }
    .list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
    }
    .list li {
      padding: 12px 16px;
      border-bottom: 1px solid var(--vy-border);
    }
    .list li:last-child { border-bottom: 0; }
    .row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      color: var(--vy-text-primary);
    }
    .row strong { color: var(--vy-text-primary); font-size: 13px; }
    .tag {
      background: rgba(34, 197, 94, 0.14);
      color: #4ade80;
      border: 1px solid rgba(34, 197, 94, 0.3);
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .tag--unknown {
      background: rgba(234, 179, 8, 0.14);
      color: #facc15;
      border-color: rgba(234, 179, 8, 0.3);
    }
    .port-badge {
      background: rgba(59, 130, 246, 0.14);
      color: #60a5fa;
      border: 1px solid rgba(59, 130, 246, 0.3);
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      font-family: ui-monospace, Menlo, monospace;
    }
    .cmdline {
      margin: 8px 0 0;
      padding: 8px 10px;
      background: var(--vy-bg-elevated);
      border: 1px solid var(--vy-border);
      border-radius: 6px;
      color: var(--vy-text-secondary);
      font-family: ui-monospace, Menlo, monospace;
      font-size: 11px;
      white-space: pre-wrap;
      word-break: break-all;
      max-height: 80px;
      overflow: auto;
    }
    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      align-items: center;
      margin-top: 10px;
    }
    .adopted-tag {
      background: rgba(34, 197, 94, 0.14);
      color: #4ade80;
      border: 1px solid rgba(34, 197, 94, 0.3);
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.03em;
    }
    .docker-badge {
      display: inline-block;
      font-size: 14px;
      line-height: 1;
      padding: 2px 6px;
      border-radius: 4px;
      background: rgba(59, 130, 246, 0.14);
      border: 1px solid rgba(59, 130, 246, 0.3);
    }
    .empty {
      padding: 40px 24px;
      text-align: center;
      color: var(--vy-text-muted);
      font-size: 13px;
    }
    .empty mat-icon {
      font-size: 40px; width: 40px; height: 40px;
      opacity: 0.4; margin-bottom: 10px;
    }
  `],
})
export class DiscoveredServicesPanelComponent implements OnInit {
  readonly agentId = input.required<string>();

  private readonly api = inject(DiscoveredServicesService);
  private readonly snackBar = inject(MatSnackBar);

  readonly entries = signal<DiscoveredService[]>([]);

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.api.listByAgent(this.agentId()).subscribe({
      next: (rows) => this.entries.set((rows ?? []).filter((r) => !r.suppressed)),
      error: () => this.entries.set([]),
    });
  }

  /** Extract just the binary name from a full path like /usr/local/bin/python3.11 */
  shortBinary(path?: string | null): string | undefined {
    if (!path) return undefined;
    const slash = path.lastIndexOf('/');
    return slash >= 0 ? path.substring(slash + 1) : path;
  }

  /** Pull port numbers from the listeningPorts JSONB field */
  getPorts(entry: DiscoveredService): number[] {
    const lp = entry.listeningPorts as Record<string, unknown> | undefined;
    if (!lp) return [];
    const ports = lp['ports'] as Array<Record<string, unknown>> | undefined;
    if (!ports) return [];
    return ports
      .map((p) => p['port'] as number)
      .filter((p) => typeof p === 'number' && p > 0);
  }

  adopt(entry: DiscoveredService): void {
    this.api.adopt(entry.oid).subscribe({
      next: (result) => {
        this.snackBar.open(
          `Adopted as "${result['name']}" (${result['type']} → ${result['target']})`,
          'OK',
          { duration: 4000 },
        );
        this.refresh();
      },
      error: (e) =>
        this.snackBar.open(
          e?.error?.message ?? 'Failed to adopt',
          'Dismiss',
          { duration: 5000 },
        ),
    });
  }

  dismiss(entry: DiscoveredService): void {
    this.api.dismiss(entry.oid).subscribe({
      next: () => {
        this.snackBar.open('Dismissed', 'OK', { duration: 2500 });
        this.refresh();
      },
      error: (e) =>
        this.snackBar.open(
          e?.error?.message ?? 'Failed to dismiss',
          'Dismiss',
          { duration: 5000 },
        ),
    });
  }

  /**
   * Phase 11 S14 — true when this discovered row originated from the
   * Docker discoverer (the cgroup path mentions docker / containerd
   * or the systemd unit looks like a Compose-managed container).
   * Used by the template to render the 🐳 badge.
   */
  isDockerEntry(entry: DiscoveredService): boolean {
    if (entry.cgroupPath && /docker|containerd/i.test(entry.cgroupPath)) {
      return true;
    }
    if (entry.systemdUnit && /docker-/i.test(entry.systemdUnit)) {
      return true;
    }
    return false;
  }
}
