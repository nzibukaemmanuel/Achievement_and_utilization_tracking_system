import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComingSoonComponent } from '@shared/components/coming-soon/coming-soon.component';

@Component({
  selector: 'auts-dashboard-page',
  imports: [ComingSoonComponent],
  template: `
    <auts-coming-soon
      title="Dashboard"
      description="A single view of your team's achievements, utilization, and activity. We're putting the finishing touches on it — check back soon."
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPageComponent {}
