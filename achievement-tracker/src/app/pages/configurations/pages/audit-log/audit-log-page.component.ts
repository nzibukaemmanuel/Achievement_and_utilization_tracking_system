import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComingSoonComponent } from '@shared/components/coming-soon/coming-soon.component';

@Component({
  selector: 'auts-audit-log-page',
  imports: [ComingSoonComponent],
  template: `
    <auts-coming-soon
      title="Audit Log"
      description="Activity and change history will be available here soon."
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuditLogPageComponent {}
