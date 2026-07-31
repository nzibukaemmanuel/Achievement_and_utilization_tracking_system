import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import { UserService } from '@core/services/user/user.service';
import {
  ADMIN_AND_DELIVERY_COACH,
  ADMIN_AND_STAFFING,
  ADMIN_DC_AND_STAFFING,
  ADMIN_ONLY,
  hasRole,
} from '@helpers/permissions';
import { CONFIGURATION_TABS } from '@core/data/configurations.data';
import { TabItem } from '@core/types/tab-nav.types';
import { TabNavComponent, ButtonComponent } from '@shared/ui-kit';
import { RoleManagementActionsService } from '@core/services/role-management/role-management-actions.service';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { BonusConfigurationActionsService } from '@core/services/bonus-configuration/bonus-configuration-actions.service';

@Component({
  selector: 'auts-configurations-shell',
  imports: [RouterOutlet, TabNavComponent, ButtonComponent],
  templateUrl: './configurations-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationsShellComponent {
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);
  private readonly auditLogSvc = inject(AuditLogService);
  protected readonly roleManagementActions = inject(RoleManagementActionsService);
  protected readonly bonusConfigActions = inject(BonusConfigurationActionsService);

  private readonly activeUrl = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  protected readonly isAdmin = computed(() => hasRole(this.userService.role(), ADMIN_ONLY));
  protected readonly canCreateFramework = computed(() =>
    hasRole(this.userService.role(), ADMIN_AND_DELIVERY_COACH),
  );
  protected readonly canAccessScoringFrameworks = computed(() =>
    hasRole(this.userService.role(), ADMIN_AND_DELIVERY_COACH),
  );
  protected readonly canAccessFeedbackTemplates = computed(() =>
    hasRole(this.userService.role(), ADMIN_AND_DELIVERY_COACH),
  );
  /** Finance can navigate directly to Audit Log, but the tab itself stays hidden — it's the only page they have, so a single-tab bar adds nothing. */
  protected readonly canAccessAuditLog = computed(() =>
    hasRole(this.userService.role(), ADMIN_AND_DELIVERY_COACH),
  );
  protected readonly canAccessStaffingTabs = computed(() =>
    hasRole(this.userService.role(), ADMIN_AND_STAFFING),
  );
  protected readonly canSeeBonusTab = computed(() =>
    hasRole(this.userService.role(), ADMIN_DC_AND_STAFFING),
  );
  protected readonly canEditBonusConfig = this.canAccessStaffingTabs;

  protected readonly isScoringFrameworks = computed(() =>
    this.activeUrl().includes('/scoring-frameworks'),
  );

  protected readonly isFeedbackTemplates = computed(() =>
    this.activeUrl().includes('/feedback-templates'),
  );

  protected readonly isRoleManagement = computed(() =>
    this.activeUrl().includes('/role-management'),
  );

  protected readonly isAuditLog = computed(() => this.activeUrl().includes('/audit-log'));

  protected readonly isBonusConfiguration = computed(() =>
    this.activeUrl().includes('/bonus-configuration'),
  );

  protected readonly auditLogLoading = this.auditLogSvc.loading;

  protected onRefreshAuditLog(): void {
    void this.auditLogSvc.loadAuditLogs(0, 500);
  }

  protected readonly tabs = computed<TabItem[]>(() =>
    CONFIGURATION_TABS.map((tab) => {
      if (tab.route === 'scoring-frameworks') {
        return { ...tab, visible: this.canAccessScoringFrameworks() };
      }
      if (tab.route === 'feedback-templates') {
        return { ...tab, visible: this.canAccessFeedbackTemplates() };
      }
      if (tab.route === 'role-management') {
        return { ...tab, visible: this.canAccessStaffingTabs() };
      }
      if (tab.route === 'bonus-configuration') {
        return { ...tab, visible: this.canSeeBonusTab() };
      }
      if (tab.route === 'audit-log') {
        return { ...tab, visible: this.canAccessAuditLog() };
      }
      return tab;
    }),
  );

  /** Hides the tab bar entirely when no tab is visible — e.g. Finance, who only reaches Audit Log directly. */
  protected readonly hasVisibleTabs = computed(() =>
    this.tabs().some((tab) => tab.visible !== false),
  );
}
