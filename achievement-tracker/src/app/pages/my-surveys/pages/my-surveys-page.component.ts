import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AppNavbarComponent } from '@shared/layouts/app-shell/components/app-navbar.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { MyFeedbackInvitesService } from '@core/services/feedback-invites/my-feedback-invites.service';
import { UserService } from '@core/services/user/user.service';
import { formatRoleLabel } from '@core/data/role-management.data';

@Component({
  selector: 'auts-my-surveys-page',
  imports: [AppNavbarComponent, SpinnerComponent, EmptyStateComponent, ButtonComponent],
  templateUrl: './my-surveys-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MySurveysPageComponent {
  protected readonly svc = inject(MyFeedbackInvitesService);
  protected readonly userSvc = inject(UserService);

  protected readonly formattedRole = computed(() => formatRoleLabel(this.userSvc.role()));
}
