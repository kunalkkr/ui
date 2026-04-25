import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthStore } from '../../core/auth/auth.store';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';

type ContactTopic =
  | 'trial' | 'upgrade' | 'enterprise' | 'license' | 'billing'
  | 'compliance' | 'suspended' | 'not-implemented' | 'general';

interface TopicMeta { label: string; description: string; }

@Component({
  selector: 'vy-contact',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterLink,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatButtonModule, MatIconModule, MatSnackBarModule,
    PageHeaderComponent,
  ],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.scss',
})
export class ContactComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly authStore = inject(AuthStore);
  private readonly snackBar = inject(MatSnackBar);

  topic: ContactTopic = 'general';
  tier = '';
  name = '';
  email = '';
  company = '';
  message = '';
  submitting = signal(false);

  private readonly topicMeta: Record<ContactTopic, TopicMeta> = {
    trial: { label: 'Start a 14-day trial', description: 'Request trial access' },
    upgrade: { label: 'Upgrade your plan', description: 'Switch to a paid tier' },
    enterprise: { label: 'Enterprise quote', description: 'Custom pricing and SSO' },
    license: { label: 'License question', description: 'Reach out about activation / seats' },
    billing: { label: 'Billing question', description: 'Invoices, refunds, payment methods' },
    compliance: { label: 'Compliance documents', description: 'SOC 2, ISO 27001, DPA' },
    suspended: { label: 'Account suspended', description: 'Restore access to your tenant' },
    'not-implemented': { label: 'Feature request', description: 'Tell us what you need' },
    general: { label: 'Contact us', description: 'Get in touch' },
  };

  ngOnInit(): void {
    this.email = this.authStore.email() ?? '';
    const q = this.route.snapshot.queryParamMap;
    const t = (q.get('topic') ?? 'general') as ContactTopic;
    if (t in this.topicMeta) this.topic = t;
    this.tier = q.get('tier') ?? '';
  }

  title(): string { return this.topicMeta[this.topic].label; }

  placeholder(): string {
    switch (this.topic) {
      case 'trial': return 'Anything we should know about your environment? (cloud providers, team size, etc.)';
      case 'upgrade': return 'When would you like the upgrade to take effect?';
      case 'enterprise': return 'Expected agent count, data residency needs, SSO provider, etc.';
      case 'suspended': return 'Any context that helps us reactivate your account quickly.';
      case 'not-implemented': return "Tell us what you're trying to do.";
      default: return 'How can we help?';
    }
  }

  submit(ev: Event): void {
    ev.preventDefault();
    if (!this.email || !this.name) return;
    this.submitting.set(true);

    const body = [
      `Topic: ${this.topic}`,
      this.tier ? `Tier: ${this.tier}` : null,
      `Name: ${this.name}`,
      `Email: ${this.email}`,
      this.company ? `Company: ${this.company}` : null,
      '',
      this.message || '(no message)',
    ].filter(Boolean).join('\n');

    const href = `mailto:support@vyomira.io?subject=${encodeURIComponent('[' + this.topic + '] Vyomira contact')}&body=${encodeURIComponent(body)}`;
    window.location.href = href;

    setTimeout(() => {
      this.submitting.set(false);
      this.snackBar.open("Opened your email client. If it didn't open, email support@vyomira.io directly.", 'Close', { duration: 6000 });
    }, 400);
  }
}
