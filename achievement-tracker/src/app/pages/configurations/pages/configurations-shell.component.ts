import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { UserService } from '@core/services/user/user.service';
import { ADMIN_ONLY, hasRole } from '@helpers/permissions';
import { CONFIGURATION_TABS } from '@core/data/configurations.data';
import { TabItem } from '@core/types/tab-nav.types';
import { TabNavComponent } from '@shared/ui-kit';

@Component({
  selector: 'auts-configurations-shell',
  imports: [RouterOutlet, TabNavComponent],
  templateUrl: './configurations-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationsShellComponent {
  private readonly userService = inject(UserService);
  private readonly isAdmin = computed(() => hasRole(this.userService.role(), ADMIN_ONLY));

  protected readonly tabs = computed<TabItem[]>(() =>
    CONFIGURATION_TABS.map((tab) =>
      tab.route === 'role-management' ? { ...tab, visible: this.isAdmin() } : tab,
    ),
  );
}
