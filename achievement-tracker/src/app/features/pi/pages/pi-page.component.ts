import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComingSoonComponent } from '@shared/components/coming-soon/coming-soon.component';

@Component({
  selector: 'auts-pi-page',
  imports: [ComingSoonComponent],
  template: `
    <auts-coming-soon
      title="PI"
      description="Submit and review Performance Indicators from this page. We're getting the workflow ready — see you soon."
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiPageComponent {}
