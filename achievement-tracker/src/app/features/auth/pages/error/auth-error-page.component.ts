import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'auts-auth-error-page',
  imports: [RouterLink],
  templateUrl: './auth-error-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthErrorPageComponent {}
