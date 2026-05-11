import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';

@Component({
  selector: 'auts-empty-state',
  imports: [NgOptimizedImage],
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
}
