import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './core/services/theme.service';
import { TokenService } from './core/token/token.service';
import { AuthStore } from './core/auth/auth.store';
import { LicenseStore } from './core/license/license.store';

@Component({
  selector: 'vy-root',
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
export class AppComponent implements OnInit {
  private readonly themeService = inject(ThemeService);
  private readonly tokenService = inject(TokenService);
  private readonly authStore = inject(AuthStore);
  private readonly licenseStore = inject(LicenseStore);

  ngOnInit(): void {
    this.themeService.init();
    const claims = this.tokenService.decodeToken();
    if (claims) {
      this.authStore.setClaims(claims);
      // Bootstrap license state for authenticated tenant users (not super-admins outside impersonation).
      if (claims.role !== 0 || this.tokenService.getImpersonateTenant()) {
        this.licenseStore.load();
      }
    }
  }
}
