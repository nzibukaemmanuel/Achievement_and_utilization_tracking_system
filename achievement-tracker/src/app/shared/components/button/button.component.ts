import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent, IconName } from '@shared/components/icon/icon.component';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'filled' | 'danger' | 'ghost';
export type ButtonIconPosition = 'left' | 'right';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'inline-flex items-center justify-center gap-1 rounded-md bg-brandDarkBlue px-4 py-2 font-inter text-sm font-medium text-brandBase-50 transition-colors hover:bg-brandDarkBlue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandOrange disabled:cursor-not-allowed disabled:opacity-50',
  secondary:
    'inline-flex items-center justify-center gap-1 rounded-md border border-brandDarkBlue-100 px-4 py-2 font-inter text-sm font-medium text-brandDarkBlue-700 transition-colors hover:bg-brandBase-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50',
  outline:
    'inline-flex items-center justify-center gap-2 rounded-lg border border-brandDarkBlue-700 px-5 py-[10px] font-inter text-sm font-medium text-brandDarkBlue-700 transition-colors hover:bg-brandBase-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50',
  filled:
    'inline-flex items-center justify-center gap-2 rounded-lg bg-brandDarkBlue px-5 py-[10px] font-inter text-sm font-medium text-brandBase-50 transition-colors hover:bg-brandDarkBlue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandOrange disabled:cursor-not-allowed disabled:opacity-50',
  danger:
    'inline-flex items-center justify-center gap-1 rounded-md bg-brandError-700 px-4 py-2 font-inter text-sm font-medium text-brandBase-50 transition-colors hover:bg-brandError-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandError-700 disabled:cursor-not-allowed disabled:opacity-50',
  ghost:
    'inline-flex h-8 w-8 items-center justify-center rounded border border-brandDarkBlue-50 text-brandDarkBlue-400 transition-colors hover:bg-brandGray-50 disabled:opacity-40',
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
