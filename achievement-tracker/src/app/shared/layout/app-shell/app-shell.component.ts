import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { SidebarUiService } from '@core/services/sidebar-ui/sidebar-ui.service';
import { UserService } from '@core/services/user/user.service';
import { AppNavbarComponent } from './components/app-navbar.component';
import { AppSidebarComponent } from './components/app-sidebar.component';
import { ToastComponent } from '@shared/components/toast/toast.component';

@Component({
  selector: 'auts-app-shell',
  imports: [RouterOutlet, AppSidebarComponent, AppNavbarComponent, ToastComponent],
  templateUrl: './app-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppShellComponent {
  protected readonly ui = inject(SidebarUiService);
  protected readonly user = inject(UserService);
  private readonly router = inject(Router);

  constructor() {
    // Close the mobile drawer whenever the user navigates — common drawer UX.
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.ui.closeMobile());
  }
}
