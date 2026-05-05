import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { AppImageComponent } from '@shared/components/app-image.component';

@Component({
  selector: 'auts-auth-sso-button',
  imports: [AppImageComponent],
  template: `
    <button
      type="button"
      class="flex w-full items-center justify-center gap-2 rounded-lg bg-brandDarkBlue px-5 py-2.5 font-inter text-sm font-medium leading-normal text-brandBase-50 transition-colors duration-150 hover:bg-brandDarkBlue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandOrange"
      [attr.aria-label]="ariaLabel()"
      (click)="loginClick.emit()"
    >
      <auts-image
        src="/microsoft-logo.svg"
        alt=""
        [width]="20"
        [height]="20"
        cssClass="h-5 w-5"
      />
      <span>{{ label() }}</span>
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthSsoButtonComponent {
  public readonly label = input<string>('Sign in with Microsoft');
  public readonly ariaLabel = input<string>('Sign in with Microsoft');
  public readonly loginClick = output<void>();
}
