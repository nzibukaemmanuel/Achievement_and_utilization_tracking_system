import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';

@Component({
  selector: 'auts-not-found-page',
  imports: [ButtonComponent],
  templateUrl: './not-found-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundPageComponent {
  private readonly _location = inject(Location);

  protected browsePage(): void {
    this._location.back();
  }
}
