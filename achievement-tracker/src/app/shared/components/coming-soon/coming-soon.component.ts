import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Hammer, LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'auts-coming-soon',
  imports: [LucideAngularModule],
  templateUrl: './coming-soon.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComingSoonComponent {
  public readonly title = input.required<string>();
  public readonly description = input.required<string>();

  protected readonly Hammer = Hammer;
}
