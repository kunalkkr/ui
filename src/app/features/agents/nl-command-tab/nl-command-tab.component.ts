import { Component, inject, input, signal, OnDestroy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FormsModule } from '@angular/forms';
import { Subscription, interval, switchMap, takeWhile } from 'rxjs';
import { AgentsService } from '../services/agents.service';

interface ConversationEntry {
  type: 'question' | 'commands' | 'summary';
  content: string;
  commands?: string[];
}

@Component({
  selector: 'vy-nl-command-tab',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatInputModule, MatFormFieldModule, MatProgressSpinnerModule, FormsModule],
  templateUrl: './nl-command-tab.component.html',
  styleUrl: './nl-command-tab.component.scss',
})
export class NlCommandTabComponent implements OnDestroy {
  agentId = input.required<string>();
  private readonly agentsService = inject(AgentsService);
  private pollSub?: Subscription;

  question = '';
  asking = signal(false);
  statusMessage = signal('');
  conversation = signal<ConversationEntry[]>([]);

  ask(): void {
    if (!this.question.trim() || this.asking()) return;
    const q = this.question.trim();
    this.question = '';
    this.asking.set(true);

    this.conversation.update(c => [...c, { type: 'question', content: q }]);
    this.statusMessage.set('Thinking...');

    this.agentsService.askAgent(this.agentId(), q).subscribe({
      next: res => {
        // Direct chat response — no commands needed
        if (res.status === 'DIRECT_RESPONSE' && res.directResponse) {
          this.conversation.update(c => [...c, {
            type: 'summary',
            content: res.directResponse ?? '',
          }]);
          this.statusMessage.set('');
          this.asking.set(false);
          return;
        }

        // Diagnostic flow — show commands and poll for results
        this.conversation.update(c => [...c, {
          type: 'commands',
          content: `Dispatched ${res.commands.length} diagnostic commands`,
          commands: res.commands,
        }]);

        if (res.commands.length > 0 && res.commandIds.length > 0) {
          this.statusMessage.set('Waiting for agent to execute commands...');
          this.pollForCompletion(res.conversationId, q, res.commandIds);
        } else {
          this.statusMessage.set('');
          this.asking.set(false);
        }
      },
      error: () => {
        this.conversation.update(c => [...c, { type: 'summary', content: 'Failed to process question. Please try again.' }]);
        this.statusMessage.set('');
        this.asking.set(false);
      },
    });
  }

  private pollForCompletion(conversationId: string, question: string, _initialCommandIds: string[]): void {
    let attempts = 0;
    const maxAttempts = 30; // 30 * 3s = 90s timeout
    let prevTotal = 0;

    this.pollSub = interval(3000).pipe(
      takeWhile(() => attempts++ < maxAttempts),
      switchMap(() => this.agentsService.getConversationCommands(this.agentId(), conversationId)),
    ).subscribe({
      next: (convo) => {
        const completed = convo.filter(cmd => cmd.status === 'COMPLETED');
        const failed = convo.filter(cmd => cmd.status === 'FAILED');
        const pending = convo.filter(cmd => cmd.status !== 'COMPLETED' && cmd.status !== 'FAILED');
        const total = convo.length;
        const doneCount = completed.length + failed.length;

        // Detect if backend added new retry commands (total increased)
        if (total > prevTotal && prevTotal > 0) {
          this.statusMessage.set('Some commands failed — AI is retrying with corrected commands...');
        } else if (pending.length > 0) {
          this.statusMessage.set(`Agent executing commands... (${doneCount}/${total} done)`);
        }
        prevTotal = total;

        // Nothing yet — keep polling
        if (total === 0) return;

        // Some commands still pending
        if (pending.length > 0) {
          // If we already have completed results and have been waiting >30s,
          // don't wait for slow stragglers — summarize with what we have
          if (completed.length > 0 && attempts > 10) {
            this.statusMessage.set(`${pending.length} command(s) still running — summarizing available results...`);
            // Fall through to finalize
          } else {
            return; // Keep waiting
          }
        }

        // All done but no successes — backend auto-retries failed commands.
        // Wait up to ~15s for retries to appear, then give up.
        if (completed.length === 0) {
          if (attempts > 5) {
            this.pollSub?.unsubscribe();
            this.conversation.update(c => [...c, {
              type: 'summary',
              content: 'All diagnostic commands failed. The commands may not be compatible with this server. Please try rephrasing your question.',
            }]);
            this.statusMessage.set('');
            this.asking.set(false);
            return;
          }
          this.statusMessage.set('Commands failed — waiting for AI to retry...');
          return;
        }

        // We have completed results — finalize
        this.pollSub?.unsubscribe();
        this.statusMessage.set('Generating AI summary...');

        const results = completed
          .filter(cmd => cmd.result)
          .map(cmd => ({ command: cmd.payload ?? '', output: cmd.result ?? '' }));

        this.agentsService.getNlSummary(conversationId, question, results).subscribe({
          next: summary => {
            this.conversation.update(c => [...c, {
              type: 'summary',
              content: summary.summary,
            }]);
            this.statusMessage.set('');
            this.asking.set(false);
          },
          error: () => {
            this.conversation.update(c => [...c, { type: 'summary', content: 'Failed to generate summary.' }]);
            this.statusMessage.set('');
            this.asking.set(false);
          },
        });
      },
      error: () => {
        this.conversation.update(c => [...c, { type: 'summary', content: 'Lost connection while waiting for results.' }]);
        this.statusMessage.set('');
        this.asking.set(false);
      },
      complete: () => {
        if (this.asking()) {
          this.conversation.update(c => [...c, {
            type: 'summary',
            content: 'Commands are taking longer than expected. The agent may be busy or offline. Please try again.',
          }]);
          this.statusMessage.set('');
          this.asking.set(false);
        }
      },
    });
  }

  ngOnDestroy(): void {
    this.pollSub?.unsubscribe();
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.ask();
    }
  }
}
