import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SidebarUiService {
  public readonly mobileOpen = signal(false);
  public readonly collapsed = signal(false);

  public toggleMobile(): void {
    this.mobileOpen.update((open) => !open);
  }

  public closeMobile(): void {
    this.mobileOpen.set(false);
  }

  public toggleCollapsed(): void {
    this.collapsed.update((collapsed) => !collapsed);
  }
}
