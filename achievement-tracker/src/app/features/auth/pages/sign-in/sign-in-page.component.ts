import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AuthService } from '@core/services/auth.service';
import { AppImageComponent } from '@shared/components/app-image.component';
import { AuthSsoButtonComponent } from '@features/auth/components/auth-sso-button.component';

@Component({
  selector: 'auts-sign-in-page',
  imports: [AppImageComponent, AuthSsoButtonComponent],
  templateUrl: './sign-in-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignInPageComponent {
  private readonly auth = inject(AuthService);

  protected onSsoSignIn(): void {
    this.auth.login();
  }
}
