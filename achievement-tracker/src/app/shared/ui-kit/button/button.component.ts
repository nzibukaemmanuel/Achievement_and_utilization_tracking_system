import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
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
  // ── Filled ─────────────────────────────────────────────────────────────
  primary:
    'inline-flex items-center justify-center gap-1 rounded-md bg-brandDarkBlue px-4 py-2 font-inter text-sm font-medium text-brandBase-50 transition-colors hover:bg-brandDarkBlue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandOrange disabled:cursor-not-allowed disabled:opacity-50',
  filled:
    'inline-flex items-center justify-center gap-2 rounded-lg bg-brandDarkBlue px-5 py-2.5 font-inter text-sm font-medium text-brandBase-50 transition-colors hover:bg-brandDarkBlue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandOrange disabled:cursor-not-allowed disabled:opacity-50',
  danger:
    'inline-flex items-center justify-center gap-1 rounded-md bg-brandError-700 px-4 py-2 font-inter text-sm font-medium text-brandBase-50 transition-colors hover:bg-brandError-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandError-700 disabled:cursor-not-allowed disabled:opacity-50',
  success:
    'inline-flex items-center justify-center gap-1 rounded-md bg-brandSuccess px-4 py-2 font-inter text-sm font-medium text-brandBase-50 transition-colors hover:bg-brandSuccess-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandSuccess disabled:cursor-not-allowed disabled:opacity-50',

  // ── Bordered ────────────────────────────────────────────────────────────
  secondary:
    'inline-flex items-center justify-center gap-1 rounded-md border border-brandDarkBlue-100 px-4 py-2 font-inter text-sm font-medium text-brandDarkBlue-700 transition-colors hover:bg-brandBase-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50',
  outline:
    'inline-flex items-center justify-center gap-2 rounded-md border border-brandDarkBlue-700 px-4 py-2 font-inter text-sm font-medium text-brandDarkBlue-700 transition-colors hover:bg-brandBase-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50',

  // ── Icon-only ───────────────────────────────────────────────────────────
  /** ghost: icon-only with a subtle border — used in pagination prev/next  */
  ghost:
    'inline-flex h-8 w-8 items-center justify-center rounded border border-brandDarkBlue-50 text-brandDarkBlue-400 transition-colors hover:bg-brandGray-50 disabled:opacity-40',
  /** icon: icon-only without border — inline actions (trash, edit, menu toggle, close) */
  icon: 'inline-flex h-8 w-8 items-center justify-center rounded-lg text-brandDarkBlue-700 transition-colors hover:bg-brandBase-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50',
  /** icon-lg: larger icon-only button — theme toggle, toolbar actions */
  'icon-lg':
    'inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-brandBase-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50',
  /** avatar-trigger: user menu button with avatar + text content */
  'avatar-trigger':
    'inline-flex cursor-pointer items-center gap-2 rounded-lg p-1 transition-colors hover:bg-brandBase-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50',

  // ── Text / Link ─────────────────────────────────────────────────────────
  /** link: text with optional icon, underline on hover — "View all" */
  link: 'inline-flex items-center gap-2 font-inter text-sm text-brandDarkBlue transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50',
  /** link-plain: same as link but no underline — "Add rows" style action buttons */
  'link-plain':
    'inline-flex items-center gap-2 font-inter text-sm text-brandDarkBlue transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50',
  /** text: small xs utility button — "Apply Changes" style */
  text: 'inline-flex h-9 items-center justify-center rounded-lg px-3 py-2 font-inter text-xs font-medium text-brandDarkBlue-700 transition-colors hover:bg-brandBase-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50',
  /** text-danger: small xs utility button in danger colour — "Clear selected" */
  'text-danger':
    'inline-flex h-9 items-center justify-center rounded-lg px-3 py-2 font-inter text-xs font-medium text-brandError-700 transition-colors hover:bg-brandBase-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandError-700 disabled:cursor-not-allowed disabled:opacity-50',

  // ── Structural ──────────────────────────────────────────────────────────
  /** menu-item: full-width dropdown row — used inside menus and action sheets */
  'menu-item':
    'flex w-full items-center gap-2.5 px-4 py-2.5 font-inter text-sm text-brandDarkBlue transition-colors hover:bg-brandDarkBlue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50',
  /** menu-item-danger: full-width menu item in danger colour — Delete actions */
  'menu-item-danger':
    'flex w-full items-center gap-2.5 px-4 py-2.5 font-inter text-sm text-brandError-700 transition-colors hover:bg-brandDarkBlue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandError disabled:cursor-not-allowed disabled:opacity-50',
  /** icon-sm: small 20×20 icon-only close button used in modals */
  'icon-sm':
    'inline-flex h-5 w-5 items-center justify-center text-brandDarkBlue-400 transition-colors hover:text-brandDarkBlue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50',
  /** select-trigger: form-like dropdown trigger — border changes on hover/focus, not bg */
  'select-trigger':
    'flex h-11.25 w-full items-center justify-between rounded-lg border border-brandDarkBlue-100 bg-brandGray-50 px-4 font-inter text-sm text-brandDarkBlue-400 outline-none transition-colors hover:border-brandDarkBlue focus:border-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50',

  // ── Segmented toggle ────────────────────────────────────────────────────
  /** toggle-active: selected tab in a segmented toggle — dark fill, white text */
  'toggle-active':
    'flex items-center gap-2 bg-brandDarkBlue toggle-active-surface px-4 py-2.5 font-inter text-sm font-medium text-white',
  /** toggle-inactive: unselected tab in a segmented toggle — light fill, dark text */
  'toggle-inactive':
    'flex items-center gap-2 bg-brandBase-50 px-4 py-2.5 font-inter text-sm font-medium text-brandDarkBlue',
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
  public readonly variant = input<ButtonVariant>('primary');
  public readonly disabled = input<boolean>(false);
  public readonly type = input<'button' | 'submit' | 'reset'>('button');
  public readonly icon = input<IconName | ''>('');
  public readonly iconPosition = input<ButtonIconPosition>('left');
  public readonly iconSize = input<number>(14);
  /** Pass a router path to make the button navigate on click (e.g. link="/dashboard"). */
  public readonly link = input<string>('');
  public readonly fullWidth = input<boolean>(false);

  public readonly clicked = output<void>();

  public get classes(): string {
    const base = VARIANT_CLASSES[this.variant()];
    return this.fullWidth() ? `${base} w-full` : base;
  }

  public get iconName(): IconName {
    return this.icon() as IconName;
  }

  public onClick(): void {
    this.clicked.emit();
  }
}
