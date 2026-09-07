import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';

export type ThemePreference = 'light' | 'dark' | 'system';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly STORAGE_KEY = 'auts-theme';
  private readonly doc = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly mediaQuery: MediaQueryList | null =
    typeof globalThis.matchMedia === 'function'
      ? globalThis.matchMedia('(prefers-color-scheme: dark)')
      : null;

  private readonly _systemDark = signal(this.mediaQuery?.matches ?? false);

  /** Stored preference: light | dark | system */
  public readonly preference = signal<ThemePreference>(this.readStoredPreference());

  /** Resolved boolean — reacts to preference AND system changes */
  public readonly isDark = computed(() => {
    const pref = this.preference();
    if (pref === 'system') return this._systemDark();
    return pref === 'dark';
  });

  constructor() {
    // Re-apply whenever resolved value changes (also fires synchronously on
    // first run, so no separate applyClass call is needed at construction).
    effect(() => {
      this.applyClass(this.isDark());
    });

    // Track OS-level preference changes and animate the transition.
    this.mediaQuery?.addEventListener('change', (e) => {
      this.triggerTransition();
      this._systemDark.set(e.matches);
    });
  }

  public setPreference(pref: ThemePreference): void {
    this.triggerTransition(); // must precede signal update so .theme-transitioning is on the element when .dark toggles
    this.preference.set(pref);
    if (isPlatformBrowser(this.platformId) && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(this.STORAGE_KEY, pref);
      } catch {
        // ignore storage errors in restricted contexts
      }
    }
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
    setTimeout(() => html.classList.remove('theme-transitioning'), 350); // matches the 350ms CSS transition duration
  }

  private readStoredPreference(): ThemePreference {
    if (!isPlatformBrowser(this.platformId) || typeof localStorage === 'undefined') return 'system';
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
    } catch {
      return 'system';
    }
    return 'system';
  }
}
