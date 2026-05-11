import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComingSoonComponent } from '@shared/components/coming-soon/coming-soon.component';

@Component({
  selector: 'auts-bonus-calculator-page',
  imports: [ComingSoonComponent],
  template: `
    <auts-coming-soon
      title="Bonus Calculator"
      description="Turn achievements and utilization into bonus calculations automatically. The engine is on its way."
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusCalculatorPageComponent {}
