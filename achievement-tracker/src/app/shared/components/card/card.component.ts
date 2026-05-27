import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'auts-card',
  host: { class: 'flex flex-1' },
  templateUrl: './card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardComponent {
  public readonly title = input.required<string>();
}
