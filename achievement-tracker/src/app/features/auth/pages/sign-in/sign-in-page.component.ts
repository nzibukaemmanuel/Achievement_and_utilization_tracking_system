import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { AuthService } from '../../../../core/services/auth.service';
import { AUTH_QUICK_LINKS } from '../../constants/auth.constants';

@Component({
  selector: 'auts-sign-in-page',
  imports: [NgOptimizedImage],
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
