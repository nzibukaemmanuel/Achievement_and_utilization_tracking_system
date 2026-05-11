import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { LucideAngularModule, Menu } from 'lucide-angular';
import { SidebarUiService } from '@core/services/sidebar-ui.service';

@Component({
  selector: 'auts-navbar',
  imports: [LucideAngularModule],
  template: `
    <header
      class="flex h-20 items-center justify-between gap-4 border-b border-brandDarkBlue-50 bg-brandBase-50 px-4 sm:px-6 lg:justify-end lg:px-10"
    >
      <!-- Hamburger: mobile only. lg:hidden hides it on desktop where the sidebar is always visible. -->
      <button
        type="button"
        (click)="ui.toggleMobile()"
        [attr.aria-expanded]="ui.mobileOpen()"
        aria-controls="main-sidebar"
        [attr.aria-label]="ui.mobileOpen() ? 'Close menu' : 'Open menu'"
        class="flex h-10 w-10 items-center justify-center rounded-md text-brandDarkBlue transition-colors hover:bg-brandBase-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue lg:hidden"
      >
        <lucide-icon [img]="Menu" [size]="24" aria-hidden="true" />
      </button>

      <div
        class="flex items-center gap-2"
        role="group"
        [attr.aria-label]="'Signed in as ' + name() + ', ' + role()"
      >
        <div
          class="flex h-10 w-10 items-center justify-center rounded-full bg-brandGray-100 font-inter text-base font-medium text-brandGray-800 sm:h-12 sm:w-12"
          aria-hidden="true"
        >
          {{ initial() }}
        </div>

        <div class="hidden flex-col sm:flex">
          <span class="font-inter text-base text-brandDarkBlue">{{ name() }}</span>
          <span class="font-inter text-sm text-brandDarkBlue-400">{{ role() }}</span>
        </div>
      </div>
    </header>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppNavbarComponent {
  public readonly name = input.required<string>();
  public readonly role = input.required<string>();

  protected readonly ui = inject(SidebarUiService);
  protected readonly Menu = Menu;

  protected readonly initial = computed(() => this.name().charAt(0).toUpperCase());
}
