import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AuthService } from '@core/services/auth.service';
import { AppImageComponent } from '@shared/components/app-image.component';

@Component({
  selector: 'auts-sign-in-page',
  imports: [AppImageComponent],
  templateUrl: './sign-in-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignInPageComponent {
  private readonly auth = inject(AuthService);

  protected onSsoSignIn(): void {
    this.auth.login();
  }
}
