import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { SidebarUiService } from '@core/services/sidebar-ui/sidebar-ui.service';
import { UserService } from '@core/services/user/user.service';
import { hasRole } from '@helpers/permissions';
import { AppNavbarComponent } from './components/app-navbar.component';
import { AppSidebarComponent } from './components/app-sidebar.component';
import { DEFAULT_NAV_ITEMS } from './components/app-sidebar.data';
import { formatRoleLabel } from '@core/data/role-management.data';
import { RouteProgressBarComponent } from '@shared/components/route-progress-bar/route-progress-bar.component';
import { ToastComponent } from '@shared/ui-kit/toast/toast.component';

@Component({
  selector: 'auts-app-shell',
  imports: [
    RouterOutlet,
    AppSidebarComponent,
    AppNavbarComponent,
    ToastComponent,
    RouteProgressBarComponent,
  ],
  templateUrl: './app-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppShellComponent {
  protected readonly ui = inject(SidebarUiService);
  protected readonly user = inject(UserService);
  private readonly _router = inject(Router);

  protected readonly formattedRole = computed(() => formatRoleLabel(this.user.role()));

  protected readonly navItems = computed(() => {
    const role = this.user.role();
    return DEFAULT_NAV_ITEMS.filter(
      (item) => !item.allowedRoles || !role || hasRole(role, item.allowedRoles),
    );
  });

  constructor() {
    this._router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.ui.closeMobileDrawer());
  }
}
