import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';

@Component({
  selector: 'auts-auth-error-page',
  imports: [ButtonComponent],
  templateUrl: './auth-error-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthErrorPageComponent {
  protected retry(): void {
    window.location.reload();
  }
}
