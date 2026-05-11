import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {
  Calculator,
  ChevronLeft,
  ChevronRight,
  LucideAngularModule,
  Settings2,
  X,
} from 'lucide-angular';
import { SidebarUiService } from '@core/services/sidebar-ui.service';
import type { NavItem } from '../app-shell.types';

@Component({
  selector: 'auts-sidebar',
  imports: [LucideAngularModule, RouterLink, RouterLinkActive],
  host: {
    '(window:keydown.escape)': 'onEscape()',
  },
  template: `
    <aside
      id="main-sidebar"
      [attr.aria-label]="ariaLabel()"
      class="fixed inset-y-0 left-0 z-40 flex h-screen w-75 flex-col border-r border-brandDarkBlue-50 bg-brandBase-50 transition-[transform,width] duration-200 lg:static lg:translate-x-0"
      [class.-translate-x-full]="!ui.mobileOpen()"
      [class.lg:w-20]="ui.collapsed()"
      [class.lg:w-75]="!ui.collapsed()"
    >
      <!-- Brand row -->
      <div
        class="flex h-20 items-center border-b border-brandDarkBlue-50 px-5"
        [class.lg:justify-center]="ui.collapsed()"
        [class.lg:px-2]="ui.collapsed()"
      >
        <span
          class="flex-1 font-poppins text-xl font-medium text-brandDarkBlue"
          [class.lg:text-center]="ui.collapsed()"
          [class.lg:text-sm]="ui.collapsed()"
        >
          {{ brand() }}
        </span>

        <!-- Close button: mobile drawer only -->
        <button
          type="button"
          (click)="ui.closeMobile()"
          aria-label="Close menu"
          class="rounded-md p-1 text-brandDarkBlue transition-colors hover:bg-brandBase-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue lg:hidden"
        >
          <lucide-icon [img]="X" [size]="20" aria-hidden="true" />
        </button>
      </div>

      <!-- Nav list -->
      <nav
        aria-label="Main navigation"
        class="flex flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden px-3 py-2"
      >
        @for (item of items(); track item.route) {
          <a
            [routerLink]="item.route"
            routerLinkActive="bg-lightBlue-100 font-medium"
            ariaCurrentWhenActive="page"
            [title]="ui.collapsed() ? item.label : null"
            class="flex items-center gap-2 rounded-lg px-3 py-2 font-inter text-base text-brandDarkBlue transition-colors hover:bg-brandBase-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue"
            [class.lg:justify-center]="ui.collapsed()"
          >
            <span class="flex h-6 w-6 shrink-0 items-center justify-center">
              @if (item.iconSrc) {
                <img
                  [src]="item.iconSrc"
                  alt=""
                  width="24"
                  height="24"
                  class="block max-w-none"
                  aria-hidden="true"
                />
              } @else if (item.iconLucide) {
                <lucide-icon
                  [img]="item.iconLucide"
                  [size]="24"
                  aria-hidden="true"
                />
              }
            </span>
            <!-- Label stays in DOM for screen readers; visually hidden only when collapsed on desktop -->
            <span class="truncate" [class.lg:sr-only]="ui.collapsed()">
              {{ item.label }}
            </span>
          </a>
        }
      </nav>

      <!-- Collapse toggle: desktop only -->
      <button
        type="button"
        (click)="ui.toggleCollapsed()"
        [attr.aria-expanded]="!ui.collapsed()"
        [attr.aria-label]="ui.collapsed() ? 'Expand sidebar' : 'Collapse sidebar'"
        aria-controls="main-sidebar"
        class="absolute -right-6 top-7 hidden h-6 w-6 items-center justify-center rounded-r-lg bg-brandDarkBlue text-brandBase-50 transition-colors hover:bg-brandDarkBlue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandOrange lg:flex"
      >
        <lucide-icon
          [img]="ui.collapsed() ? ChevronRight : ChevronLeft"
          [size]="16"
          aria-hidden="true"
        />
      </button>
    </aside>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppSidebarComponent {
  public readonly brand = input<string>('AUTS');
  public readonly ariaLabel = input<string>('Sidebar');

  public readonly items = input<readonly NavItem[]>([
    { label: 'Dashboard', route: '/dashboard', iconSrc: 'icons/dashboard.svg' },
    { label: 'Projects', route: '/projects', iconSrc: 'icons/projects.svg' },
    { label: 'PI', route: '/pi', iconSrc: 'icons/pi.svg' },
    { label: 'Bonus Calculator', route: '/bonus-calculator', iconLucide: Calculator },
    { label: 'Configurations', route: '/configurations', iconLucide: Settings2 },
  ]);

  protected readonly ui = inject(SidebarUiService);

  protected readonly ChevronLeft = ChevronLeft;
  protected readonly ChevronRight = ChevronRight;
  protected readonly X = X;

  protected onEscape(): void {
    if (this.ui.mobileOpen()) {
      this.ui.closeMobile();
    }
  }
}
