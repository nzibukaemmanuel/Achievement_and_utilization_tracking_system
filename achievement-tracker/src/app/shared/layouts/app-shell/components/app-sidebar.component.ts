import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SidebarUiService } from '@core/services/sidebar-ui/sidebar-ui.service';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import type { NavItem } from '../app-shell.interfaces';
import { DEFAULT_NAV_ITEMS } from './app-sidebar.data';

@Component({
  selector: 'auts-sidebar',
  imports: [ButtonComponent, IconComponent, RouterLink, RouterLinkActive],
  host: {
    '(window:keydown.escape)': 'onEscape()',
  },
  templateUrl: './app-sidebar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppSidebarComponent {
  public readonly brand = input<string>('AUTS');
  public readonly ariaLabel = input<string>('Sidebar');
  public readonly items = input<readonly NavItem[]>(DEFAULT_NAV_ITEMS);

  protected readonly ui = inject(SidebarUiService);

  protected onEscape(): void {
    if (this.ui.mobileOpen()) {
      this.ui.closeMobileDrawer();
    }
  }
}
