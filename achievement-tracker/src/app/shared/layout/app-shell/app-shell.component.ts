import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { SidebarUiService } from '@core/services/sidebar-ui.service';
import { AppNavbarComponent } from './components/app-navbar.component';
import { AppSidebarComponent } from './components/app-sidebar.component';

@Component({
  selector: 'auts-app-shell',
  imports: [RouterOutlet, AppSidebarComponent, AppNavbarComponent],
  template: `
    <!-- Skip link: only visible when focused, lets keyboard users jump past nav. -->
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brandDarkBlue focus:px-4 focus:py-2 focus:font-inter focus:text-sm focus:text-brandBase-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandOrange"
    >
      Skip to main content
    </a>

    <div class="flex h-screen w-full bg-brandBase-50">
      <auts-sidebar />

      <!-- Mobile backdrop — only renders when drawer is open. -->
      @if (ui.mobileOpen()) {
        <div
          class="fixed inset-0 z-30 bg-black/50 lg:hidden"
          (click)="ui.closeMobile()"
          aria-hidden="true"
        ></div>
      }

      <div class="flex min-w-0 flex-1 flex-col">
        <auts-navbar name="Patricia" role="Admin" />

        <main
          id="main-content"
          tabindex="-1"
          class="flex-1 overflow-y-auto bg-brandBase-200 focus:outline-none"
        >
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppShellComponent {
  protected readonly ui = inject(SidebarUiService);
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
