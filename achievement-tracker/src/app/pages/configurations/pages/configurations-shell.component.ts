import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { UserService } from '@core/services/user/user.service';
import { ADMIN_ONLY, hasRole } from '@helpers/permissions';
import { TabItem, TabNavComponent } from '@shared/ui-kit';

@Component({
  selector: 'auts-configurations-shell',
  imports: [RouterOutlet, TabNavComponent],
  templateUrl: './configurations-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationsShellComponent {
  private readonly userService = inject(UserService);
  private readonly isAdmin = computed(() => hasRole(this.userService.role(), ADMIN_ONLY));

  protected readonly tabs = computed<TabItem[]>(() => [
    { label: 'Scoring Frameworks', route: 'scoring-frameworks' },
    { label: 'Global Metrics', route: 'global-metrics' },
    { label: 'Role Management', route: 'role-management', visible: this.isAdmin() },
    { label: 'Audit Log', route: 'audit-log' },
  ]);
}
