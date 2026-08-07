import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgClass } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TabItem } from '@core/types/tab-nav.types';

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
  /** Currently active tab's value, used only for click-based (non-route) tabs. */
  public readonly activeValue = input<string>('');
  /** Emits a click-based tab's value (or label, if no value is set) when selected. */
  public readonly tabSelected = output<string>();

  protected tabValue(tab: TabItem): string {
    return tab.value ?? tab.label;
  }

  protected onTabClick(tab: TabItem): void {
    this.tabSelected.emit(this.tabValue(tab));
  }
}
