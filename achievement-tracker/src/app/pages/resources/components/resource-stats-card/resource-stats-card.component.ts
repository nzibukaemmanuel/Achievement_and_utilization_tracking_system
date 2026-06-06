import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'auts-resource-stats-card',
  templateUrl: './resource-stats-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResourceStatsCardComponent {
  public readonly label = input.required<string>();
  public readonly value = input.required<number | string>();
  public readonly iconSrc = input.required<string>();
  public readonly highlightColor = input<'blue' | 'orange' | 'green' | 'gray'>('blue');
}
