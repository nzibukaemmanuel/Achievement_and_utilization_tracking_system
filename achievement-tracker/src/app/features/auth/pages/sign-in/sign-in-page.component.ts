import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AuthService } from '@core/services/auth/auth.service';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';

@Component({
  selector: 'auts-sign-in-page',
  imports: [SpinnerComponent],
  templateUrl: './sign-in-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignInPageComponent {
  protected readonly loading = signal(false);

  private readonly auth = inject(AuthService);

  protected signIn(): void {
    this.loading.set(true);
    this.auth.login();
  }
}
