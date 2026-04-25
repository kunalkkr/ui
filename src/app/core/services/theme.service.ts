import { Injectable, signal } from '@angular/core';

const THEME_KEY = 'vy_theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly isDark = signal(this.loadTheme());

  toggle(): void {
    const newValue = !this.isDark();
    this.isDark.set(newValue);
    localStorage.setItem(THEME_KEY, newValue ? 'dark' : 'light');
    this.applyTheme(newValue);
  }

  init(): void {
    this.applyTheme(this.isDark());
  }

  private loadTheme(): boolean {
    const stored = localStorage.getItem(THEME_KEY);
    return stored ? stored === 'dark' : true; // default dark
  }

  private applyTheme(dark: boolean): void {
    document.documentElement.classList.toggle('light-theme', !dark);
  }
}
