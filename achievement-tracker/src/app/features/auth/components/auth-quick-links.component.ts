import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { AuthQuickLink } from '@core/types/auth.types';

@Component({
  selector: 'auts-auth-quick-links',
  template: `
    <nav
      class="flex h-[21px] w-[352px] items-center justify-center gap-[1px] px-1"
      aria-label="Quick links"
    >
      @for (link of links(); track $index) {
        <a
          class="h-[21px] w-[117px] text-center font-inter text-[14px] font-normal leading-[21px] text-brandDarkBlue-400 transition-colors duration-150 hover:text-brandOrange focus-visible:rounded-[2px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-brandDarkBlue"
          [href]="link.href"
        >
          {{ link.label }}
        </a>
      }
    </nav>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthQuickLinksComponent {
  public readonly links = input.required<AuthQuickLink[]>();
}
