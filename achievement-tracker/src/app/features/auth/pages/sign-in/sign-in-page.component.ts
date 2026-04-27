import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { AuthQuickLinksComponent } from '../../components/auth-quick-links.component';
import { AuthSsoButtonComponent } from '../../components/auth-sso-button.component';

@Component({
  selector: 'auts-sign-in-page',
  imports: [NgOptimizedImage, AuthSsoButtonComponent, AuthQuickLinksComponent],
  templateUrl: './sign-in-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignInPageComponent {
  protected readonly quickLinks = [
    { label: 'Terms of service', href: '#' },
    { label: 'Privacy Policy', href: '#' },
    { label: 'Contact Support', href: '#' },
  ] as const;

  protected onSsoSignIn(): void {
    // Intentionally left without behavior until auth wiring is added.
  }
}
