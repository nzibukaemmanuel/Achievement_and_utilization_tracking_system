import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AppNavbarComponent } from '@shared/layouts/app-shell/components/app-navbar.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { MyFeedbackInvitesService } from '@core/services/feedback-invites/my-feedback-invites.service';
import { UserService } from '@core/services/user/user.service';
import { UserRole } from '@core/enums/user-role.enum';
import { formatRoleLabel } from '@core/data/role-management.data';
import {
  MY_SURVEYS_STATUS_OPTIONS,
  MY_SURVEYS_STATUS_BADGES,
  MY_SURVEYS_EMPTY_STATE,
} from '@core/data/my-surveys.data';
import type { FeedbackInviteStatus } from '@core/types/feedback-invite.types';

@Component({
  selector: 'auts-my-surveys-page',
  imports: [
    AppNavbarComponent,
    SpinnerComponent,
    EmptyStateComponent,
    ButtonComponent,
    DropdownFilterComponent,
  ],
  templateUrl: './my-surveys-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MySurveysPageComponent {
  protected readonly svc = inject(MyFeedbackInvitesService);
  protected readonly userSvc = inject(UserService);

  protected readonly formattedRole = computed(() => formatRoleLabel(this.userSvc.role()));
  /** A pure Stakeholder has no other pages to return to — only show the link for other roles. */
  protected readonly isStakeholder = computed(() => this.userSvc.role() === UserRole.Stakeholder);

  protected readonly statusOptions = MY_SURVEYS_STATUS_OPTIONS;
  protected readonly selectedStatus = signal<FeedbackInviteStatus | ''>('PENDING');

  protected readonly filteredInvites = computed(() => {
    const status = this.selectedStatus();
    return status
      ? this.svc.invites().filter((invite) => invite.status === status)
      : this.svc.invites();
  });

  protected readonly emptyState = computed(() => MY_SURVEYS_EMPTY_STATE[this.selectedStatus()]);

  protected onStatusFilter(value: string): void {
    this.selectedStatus.set(value as FeedbackInviteStatus | '');
  }

  protected badgeFor(status: FeedbackInviteStatus) {
    return MY_SURVEYS_STATUS_BADGES[status];
  }
}
