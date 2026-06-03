import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgClass } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TabItem } from '@core/types/tab-nav.types';
export type { TabItem } from '@core/types/tab-nav.types';

@Component({
  selector: 'auts-tab-nav',
  imports: [NgClass, RouterLink, RouterLinkActive],
  templateUrl: './tab-nav.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabNavComponent {
  public readonly tabs = input.required<TabItem[]>();
  /** Extra Tailwind classes applied to the inner <nav> element. */
  public readonly navClass = input<string>('');
}
