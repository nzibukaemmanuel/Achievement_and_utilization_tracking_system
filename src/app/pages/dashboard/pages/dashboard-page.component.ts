import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TabNavComponent } from '@shared/ui-kit/tab-nav/tab-nav.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { DashboardStore } from '@store/dashboard.store';
import { UserService } from '@core/services/user/user.service';
import { hasRole } from '@helpers/permissions';
import { DASHBOARD_TABS } from '@core/data/dashboard.data';
import type { TabItem } from '@core/types/tab-nav.types';

@Component({
  selector: 'auts-dashboard-page',
  imports: [RouterOutlet, TabNavComponent, SpinnerComponent, ButtonComponent],
  providers: [DashboardStore],
  host: { '(document:click)': 'onDocumentClick($event)' },
  templateUrl: './dashboard-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPageComponent {
  protected readonly store = inject(DashboardStore);
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);

  protected readonly tabs = computed<TabItem[]>(() =>
    DASHBOARD_TABS.filter((tab) => hasRole(this.userService.role(), tab.allowedRoles)).map(
      (tab) => ({ label: tab.label, route: tab.value }),
    ),
  );

  /** Roles with a single accessible tab (e.g. Finance, Bonus Expenditure only) skip the redundant tab nav. */
  protected readonly showTabNav = computed(() => this.tabs().length > 1);

  protected readonly isBonusTab = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() => this.router.url.includes('bonus-expenditure')),
    ),
    { initialValue: false },
  );

  protected toggleExportDropdown(event: Event): void {
    event.stopPropagation();
    if (!this.store.exportDropdownOpen()) {
      const btn = event.currentTarget as HTMLElement;
      const rect = btn.getBoundingClientRect();
      this.store.setExportMenuOpen(true, { top: rect.bottom + 4, left: rect.right - 224 });
    } else {
      this.store.setExportMenuOpen(false);
    }
  }

  protected onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('[data-dropdown]')) {
      this.store.closeMenu();
    }
    if (!target.closest('[data-export-dropdown]')) {
      this.store.closeExportDropdown();
    }
  }
}
