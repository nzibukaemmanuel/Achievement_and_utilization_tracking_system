import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';

@Component({
  selector: 'auts-tooltip',
  templateUrl: './tooltip.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'relative inline-flex',
    '(mouseenter)': 'visible.set(true)',
    '(mouseleave)': 'visible.set(false)',
  },
})
export class TooltipComponent {
  public readonly text = input.required<string>();
  protected readonly visible = signal(false);
}
