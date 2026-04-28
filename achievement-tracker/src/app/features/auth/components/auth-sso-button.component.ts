import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'auts-auth-sso-button',
  imports: [],
  template: `
    <button
      type="button"
      class="flex h-[37px] w-[88px] items-center justify-center gap-2 rounded-[8px] bg-brandOrange-700 px-3 py-2 font-inter text-[12px] font-medium leading-[18px] text-brandBase-50"
      [attr.aria-label]="ariaLabel()"
      (click)="pressed.emit()"
    >
      {{ label() }}
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthSsoButtonComponent {
  public readonly label = input.required<string>();
  public readonly ariaLabel = input<string>('Sign in with SSO');
  public readonly pressed = output<void>();
}
