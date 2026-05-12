import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComingSoonComponent } from '@shared/components/coming-soon/coming-soon.component';

@Component({
  selector: 'auts-pi-page',
  imports: [ComingSoonComponent],
  templateUrl: './pi-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiPageComponent {}
