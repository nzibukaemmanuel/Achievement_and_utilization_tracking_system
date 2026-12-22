import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AppImageComponent } from '@shared/components/app-image.component';

@Component({
  selector: 'auts-empty-state',
  imports: [AppImageComponent],
  host: { class: 'flex flex-1 flex-col' },
  templateUrl: './empty-state.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  public readonly title = input.required<string>();
  public readonly description = input.required<string>();
  public readonly illustrationSrc = input.required<string>();
  public readonly illustrationWidth = input<number>(172);
  public readonly illustrationHeight = input<number>(127);
  /** `large` for pages where the message is the main content, such as an empty report. */
  public readonly size = input<'default' | 'large'>('default');
}
