import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Params, RouterLink } from '@angular/router';
import {
  BORDERED_BUTTON_CLASSES,
  FILLED_BUTTON_BASE_CLASSES,
} from '@shared/ui-kit/button/button.data';
import { IconComponent, IconName } from '@shared/ui-kit/icon/icon.component';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'filled'
  | 'danger'
  | 'success'
  | 'ghost'
  | 'icon'
  | 'icon-action'
  | 'icon-action-danger'
  | 'icon-lg'
  | 'avatar-trigger'
  | 'link'
  | 'link-plain'
  | 'menu-item'
  | 'menu-item-danger'
  | 'icon-sm'
  | 'select-trigger'
  | 'text'
  | 'text-danger'
  | 'toggle-active'
  | 'toggle-inactive';

export type ButtonIconPosition = 'left' | 'right';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: `${FILLED_BUTTON_BASE_CLASSES} gap-1 rounded-md px-3 py-1.5 lg:px-4 lg:py-2`,
  filled: `${FILLED_BUTTON_BASE_CLASSES} gap-1.5 rounded-lg px-3.5 py-2 lg:gap-2 lg:px-5 lg:py-2.5`,
  danger:
    'inline-flex items-center justify-center gap-1 rounded-md bg-danger px-3 py-1.5 font-inter text-xs font-medium text-brandBase-50 transition hover:bg-brandError-800 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandError-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 lg:px-4 lg:py-2 lg:text-sm',
  success:
    'inline-flex items-center justify-center gap-1 rounded-md bg-brandSuccess px-3 py-1.5 font-inter text-xs font-medium text-brandBase-50 transition hover:bg-brandSuccess-600 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandSuccess disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 lg:px-4 lg:py-2 lg:text-sm',

  secondary: BORDERED_BUTTON_CLASSES,
  outline: BORDERED_BUTTON_CLASSES,

  ghost:
    'inline-flex h-8 w-8 items-center justify-center rounded border border-brandDarkBlue-50 text-brandDarkBlue-400 transition hover:bg-brandGray-50 active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100',
  icon: 'inline-flex h-8 w-8 items-center justify-center rounded-lg text-brandDarkBlue-700 transition hover:bg-brandBase-200 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
  'icon-action':
    'inline-flex h-8 w-8 items-center justify-center rounded-lg text-brandDarkBlue-700 transition hover:bg-brandDarkBlue-50 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
  'icon-action-danger':
    'inline-flex h-8 w-8 items-center justify-center rounded-lg text-brandError-700 transition hover:bg-brandError-50 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandError-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
  'icon-lg':
    'inline-flex h-10 w-10 items-center justify-center rounded-lg transition hover:bg-brandBase-200 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
  'avatar-trigger':
    'inline-flex cursor-pointer items-center gap-2 rounded-lg p-1 transition hover:bg-brandBase-200 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',

  link: 'inline-flex items-center gap-2 font-inter text-sm text-brandDarkBlue transition hover:underline active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
  'link-plain':
    'inline-flex items-center gap-2 font-inter text-sm text-brandDarkBlue transition active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
  text: 'inline-flex h-8 items-center justify-center rounded-lg px-2.5 py-1.5 font-inter text-xs font-medium text-brandDarkBlue-700 transition hover:bg-brandBase-200 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 lg:h-9 lg:px-3 lg:py-2',
  'text-danger':
    'inline-flex h-8 items-center justify-center rounded-lg px-2.5 py-1.5 font-inter text-xs font-medium text-brandError-700 transition hover:bg-brandBase-200 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandError-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 lg:h-9 lg:px-3 lg:py-2',

  'menu-item':
    'flex w-full items-center gap-2 px-3 py-2 font-inter text-xs text-brandDarkBlue transition hover:bg-brandDarkBlue-50 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 lg:gap-2.5 lg:px-4 lg:py-2.5 lg:text-sm',
  'menu-item-danger':
    'flex w-full items-center gap-2 px-3 py-2 font-inter text-xs text-brandError-700 transition hover:bg-brandDarkBlue-50 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandError disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 lg:gap-2.5 lg:px-4 lg:py-2.5 lg:text-sm',
  'icon-sm':
    'inline-flex h-5 w-5 items-center justify-center text-brandDarkBlue-800 transition hover:text-brandDarkBlue-600 active:scale-[0.9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
  'select-trigger':
    'flex h-11.25 w-full items-center justify-between rounded-lg border border-brandDarkBlue-100 bg-brandGray-50 px-4 font-inter text-sm text-brandDarkBlue-400 outline-none transition hover:border-brandDarkBlue focus:border-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50',

  'toggle-active':
    'flex items-center gap-1 px-2.5 py-2 text-xs md:gap-1 md:px-2.5 md:py-2 md:text-xs lg:gap-2 lg:px-4 lg:py-2.5 lg:text-sm bg-brandDarkBlue toggle-active-surface font-inter font-medium text-white transition duration-200 ease-out active:scale-[0.98] focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-brandOrange',
  'toggle-inactive':
    'flex items-center gap-1 px-2.5 py-2 text-xs md:gap-1 md:px-2.5 md:py-2 md:text-xs lg:gap-2 lg:px-4 lg:py-2.5 lg:text-sm bg-brandBase-50 font-inter font-medium text-brandDarkBlue transition duration-200 ease-out active:scale-[0.98] focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-brandDarkBlue',
};

@Component({
  selector: 'auts-button',
  imports: [IconComponent, RouterLink],
  templateUrl: './button.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class ButtonComponent {
  public readonly label = input<string>('');
  public readonly ariaLabel = input<string>('');
  /** Forwarded to the inner native <button> as `role` — set when composing this component into a wider ARIA pattern (e.g. `role="tab"`), since a plain `role` attribute would otherwise land on this component's host element instead of the button it renders. */
  public readonly role = input<string>('');
  /** Forwarded to the inner native <button> as `aria-selected` — pair with `role="tab"`. */
  public readonly ariaSelected = input<boolean | null>(null);
  public readonly variant = input<ButtonVariant>('primary');
  public readonly disabled = input<boolean>(false);
  public readonly type = input<'button' | 'submit' | 'reset'>('button');
  public readonly icon = input<IconName | ''>('');
  public readonly iconPosition = input<ButtonIconPosition>('left');
  public readonly iconSize = input<number>(14);
  public readonly link = input<string>('');
  /** Query params added to the link, for a destination that restores its state from the URL. */
  public readonly linkQueryParams = input<Params | null>(null);
  public readonly fullWidth = input<boolean>(false);
  public readonly compact = input<boolean>(false);
  /** Shows a spinner in place of the icon and disables the button while true. */
  public readonly loading = input<boolean>(false);

  public readonly clicked = output<void>();

  public get classes(): string {
    const base = VARIANT_CLASSES[this.variant()];
    const withCompact = this.compact() ? base.replace('px-4', 'px-3') : base;
    const withWidth = this.fullWidth() ? `${withCompact} w-full` : withCompact;
    if (!this.disabled()) return withWidth;
    let result = withWidth;
    if (result.includes('disabled:bg-')) {
      result = result.replace('bg-brandDarkBlue ', '');
    }
    if (result.includes('disabled:hover:bg-')) {
      result = result.replace('hover:bg-brandDarkBlue-800 ', '');
    }
    if (result.includes('disabled:text-')) {
      result = result.replace('text-brandBase-50 ', '');
    }
    return result;
  }

  public get iconName(): IconName {
    return this.icon() as IconName;
  }

  public onClick(): void {
    this.clicked.emit();
  }
}
