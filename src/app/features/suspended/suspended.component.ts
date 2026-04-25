import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TokenService } from '../../core/token/token.service';

@Component({
  selector: 'vy-suspended',
  standalone: true,
  imports: [CommonModule, RouterLink, MatButtonModule, MatIconModule],
  templateUrl: './suspended.component.html',
  styleUrl: './suspended.component.scss',
})
export class SuspendedComponent {
  private readonly tokenService = inject(TokenService);
  private readonly router = inject(Router);

  email(): string { return this.tokenService.getEmail() ?? '—'; }

  backToLogin(): void {
    this.tokenService.clearTokens();
    this.router.navigate(['/auth/login']);
  }
}
