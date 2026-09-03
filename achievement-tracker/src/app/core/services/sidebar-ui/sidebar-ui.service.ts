import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SidebarUiService {
  public readonly mobileOpen = signal(false);
  public readonly collapsed = signal(false);
  public readonly tabletHidden = signal(false);

  public toggle(target: 'mobile' | 'collapsed' | 'tabletHidden'): void {
    const signals = {
      mobile: this.mobileOpen,
      collapsed: this.collapsed,
      tabletHidden: this.tabletHidden,
    } as const;
    signals[target].update((v) => !v);
  }

  public closeMobile(): void {
    this.mobileOpen.set(false);
  }
}
