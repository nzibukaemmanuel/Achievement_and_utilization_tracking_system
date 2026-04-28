import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { AuthQuickLinksComponent } from '../../components/auth-quick-links.component';
import { AuthSsoButtonComponent } from '../../components/auth-sso-button.component';
import { AuthService } from '../../../../core/services/auth.service';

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

  private readonly auth = inject(AuthService);

  protected onSsoSignIn(): void {
    this.auth.login();
  }
}
