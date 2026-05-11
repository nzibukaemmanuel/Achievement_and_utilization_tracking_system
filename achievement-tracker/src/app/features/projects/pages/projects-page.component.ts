import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComingSoonComponent } from '@shared/components/coming-soon/coming-soon.component';

@Component({
  selector: 'auts-projects-page',
  imports: [ComingSoonComponent],
  template: `
    <auts-coming-soon
      title="Projects"
      description="Create projects, assign team members, and follow delivery progress from here. We're still wiring it up — back shortly."
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsPageComponent {}
