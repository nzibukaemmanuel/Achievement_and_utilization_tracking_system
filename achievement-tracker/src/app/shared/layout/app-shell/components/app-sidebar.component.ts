import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ChevronLeft, ChevronRight, LucideAngularModule, X } from 'lucide-angular';
import { SidebarUiService } from '@core/services/sidebar-ui.service';
import type { NavItem } from '../app-shell.interfaces';
import { DEFAULT_NAV_ITEMS } from './app-sidebar.data';

@Component({
  selector: 'auts-sidebar',
  imports: [LucideAngularModule, RouterLink, RouterLinkActive],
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

  protected readonly ChevronLeft = ChevronLeft;
  protected readonly ChevronRight = ChevronRight;
  protected readonly X = X;

  protected onEscape(): void {
    if (this.ui.mobileOpen()) {
      this.ui.closeMobile();
    }
  }
}
