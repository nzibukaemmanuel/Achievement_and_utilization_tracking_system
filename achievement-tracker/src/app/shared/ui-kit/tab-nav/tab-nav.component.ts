import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgClass } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface TabItem {
  label: string;
  route: string;
  /** When false the tab is hidden. Omit or pass true to show it. */
  visible?: boolean;
  /** Extra Tailwind classes applied to this tab's anchor element. */
  extraClass?: string;
}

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
