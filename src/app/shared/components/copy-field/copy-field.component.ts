import { Component, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'vy-copy-field',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatTooltipModule],
  templateUrl: './copy-field.component.html',
  styleUrl: './copy-field.component.scss',
})
export class CopyFieldComponent {
  private readonly snackBar = inject(MatSnackBar);

  readonly value = input.required<string>();
  readonly label = input<string>('');
  readonly mono = input<boolean>(false);

  copied = signal(false);

  copy(): void {
    navigator.clipboard.writeText(this.value()).then(() => {
      this.copied.set(true);
      this.snackBar.open('Copied to clipboard', 'Close', { duration: 1500 });
      setTimeout(() => this.copied.set(false), 2000);
    }).catch(() => {
      this.snackBar.open('Copy failed — select manually', 'Close', { duration: 2000 });
    });
  }
}
