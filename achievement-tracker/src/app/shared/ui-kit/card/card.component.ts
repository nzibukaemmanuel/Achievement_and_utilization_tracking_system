import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type CardVariant = 'default' | 'detail' | 'stat';

@Component({
  selector: 'auts-card',
  host: { class: 'flex flex-1' },
  templateUrl: './card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardComponent {
  public readonly title = input.required<string>();
  public readonly variant = input<CardVariant>('default');
  public readonly subtitle = input<string>('');

  protected readonly isDetail = computed(() => this.variant() === 'detail');
  protected readonly isStat = computed(() => this.variant() === 'stat');
}
