import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AuthService } from '@core/services/auth.service';
import { AUTH_QUICK_LINKS } from '@features/auth/constants/auth.constants';
import { AppImageComponent } from '@shared/components/app-image.component';
import { AuthSsoButtonComponent } from '@features/auth/components/auth-sso-button.component';
import { AuthQuickLinksComponent } from '@features/auth/components/auth-quick-links.component';

@Component({
  selector: 'auts-sign-in-page',
  imports: [AppImageComponent, AuthSsoButtonComponent, AuthQuickLinksComponent],
  templateUrl: './sign-in-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignInPageComponent {
  protected readonly quickLinks = AUTH_QUICK_LINKS;

  private readonly auth = inject(AuthService);

  protected onSsoSignIn(): void {
    this.auth.login();
  }
}
