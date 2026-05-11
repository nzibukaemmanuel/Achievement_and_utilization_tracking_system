import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SidebarUiService {
  public readonly mobileOpen = signal(false);
  public readonly collapsed = signal(false);

  public toggle(target: 'mobile' | 'collapsed'): void {
    const signal = target === 'mobile' ? this.mobileOpen : this.collapsed;
    signal.update((v) => !v);
  }

  public closeMobile(): void {
    this.mobileOpen.set(false);
  }
}
