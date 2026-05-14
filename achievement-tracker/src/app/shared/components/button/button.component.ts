import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'rounded-md bg-brandDarkBlue px-4 py-2 font-inter text-sm font-medium text-brandBase-50 transition-colors hover:bg-brandDarkBlue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandOrange disabled:cursor-not-allowed disabled:opacity-50',
  secondary:
    'rounded-md border border-brandDarkBlue-100 px-4 py-2 font-inter text-sm font-medium text-brandDarkBlue-700 transition-colors hover:bg-brandBase-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50',
  danger:
    'rounded-md bg-brandError-700 px-4 py-2 font-inter text-sm font-medium text-brandBase-50 transition-colors hover:bg-brandError-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandError-700 disabled:cursor-not-allowed disabled:opacity-50',
};

@Component({
  selector: 'auts-button',
  templateUrl: './button.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonComponent {
  public readonly label = input.required<string>();
  public readonly variant = input<ButtonVariant>('primary');
  public readonly disabled = input<boolean>(false);

  public readonly clicked = output<void>();

  public get classes(): string {
    return VARIANT_CLASSES[this.variant()];
  }

  public onClick(): void {
    this.clicked.emit();
  }
}
