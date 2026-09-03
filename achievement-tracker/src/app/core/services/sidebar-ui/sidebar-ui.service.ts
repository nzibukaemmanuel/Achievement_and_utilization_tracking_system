import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SidebarUiService {
  public readonly mobileOpen = signal(false);
  public readonly collapsed = signal(false);
  public readonly tabletHidden = signal(false);

  public toggleMobileDrawer(): void {
    this.mobileOpen.update((open) => !open);
  }

  public toggleCollapsed(): void {
    this.collapsed.update((collapsed) => !collapsed);
  }

  public toggleTabletHidden(): void {
    this.tabletHidden.update((hidden) => !hidden);
  }

  public closeMobileDrawer(): void {
    this.mobileOpen.set(false);
  }
}
