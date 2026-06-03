import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';

export type ThemePreference = 'light' | 'dark' | 'system';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly STORAGE_KEY = 'auts-theme';
  private readonly doc = inject(DOCUMENT);
  private readonly mediaQuery = globalThis.matchMedia('(prefers-color-scheme: dark)');

  private readonly _systemDark = signal(this.mediaQuery.matches);

  /** Stored preference: light | dark | system */
  public readonly preference = signal<ThemePreference>(this.readStoredPreference());

  /** Resolved boolean — reacts to preference AND system changes */
  public readonly isDark = computed(() => {
    const pref = this.preference();
    if (pref === 'system') return this._systemDark();
    return pref === 'dark';
  });

  constructor() {
    // Apply immediately (prevents flash of wrong theme before first render)
    this.applyClass(this.isDark());

    // Re-apply whenever resolved value changes
    effect(() => {
      this.applyClass(this.isDark());
    });

    // Track OS-level preference changes
    this.mediaQuery.addEventListener('change', (e) => {
      this._systemDark.set(e.matches);
    });
  }

  public setPreference(pref: ThemePreference): void {
    this.preference.set(pref);
    localStorage.setItem(this.STORAGE_KEY, pref);
    this.triggerTransition();
  }

  /** Toggles between light and dark based on the current resolved state */
  public cycle(): void {
    this.setPreference(this.isDark() ? 'light' : 'dark');
  }

  private applyClass(dark: boolean): void {
    this.doc.documentElement.classList.toggle('dark', dark);
  }

  /** Briefly adds .theme-transitioning so CSS can animate the switch */
  private triggerTransition(): void {
    const html = this.doc.documentElement;
    html.classList.add('theme-transitioning');
    setTimeout(() => html.classList.remove('theme-transitioning'), 300);
  }

  private readStoredPreference(): ThemePreference {
    const stored = localStorage.getItem(this.STORAGE_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
    return 'system';
  }
}
