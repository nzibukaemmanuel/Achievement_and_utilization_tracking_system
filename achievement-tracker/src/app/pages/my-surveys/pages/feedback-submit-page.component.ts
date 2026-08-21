import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AppNavbarComponent } from '@shared/layouts/app-shell/components/app-navbar.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { AppImageComponent } from '@shared/components/app-image.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { FormRendererComponent } from '@shared/components/form-renderer/form-renderer.component';
import { MyFeedbackInvitesService } from '@core/services/feedback-invites/my-feedback-invites.service';
import { UserService } from '@core/services/user/user.service';
import { formatRoleLabel } from '@core/data/role-management.data';
import { formatMonthYear } from '@helpers/date.utils';
import { getHomeRoute } from '@helpers/permissions';

@Component({
  selector: 'auts-feedback-submit-page',
  imports: [
    AppNavbarComponent,
    SpinnerComponent,
    EmptyStateComponent,
    AppImageComponent,
    ButtonComponent,
    IconComponent,
    FormRendererComponent,
  ],
  templateUrl: './feedback-submit-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeedbackSubmitPageComponent implements OnInit {
  private readonly _route = inject(ActivatedRoute);
  protected readonly svc = inject(MyFeedbackInvitesService);
  protected readonly userSvc = inject(UserService);

  protected readonly formattedRole = computed(() => formatRoleLabel(this.userSvc.role()));
  protected readonly homeRoute = computed(() => getHomeRoute(this.userSvc.role()));

  protected readonly periodRange = computed(() => {
    const currentInvite = this.svc.detail();
    if (!currentInvite) return '';
    return `${formatMonthYear(currentInvite.piPeriodStartDate)} – ${formatMonthYear(currentInvite.piPeriodEndDate)}`;
  });

  protected readonly inviteId = signal('');
  protected readonly submitted = signal(false);
  protected readonly submitting = signal(false);

  private readonly _formRenderer = viewChild(FormRendererComponent);

  public ngOnInit(): void {
    const id = this._route.snapshot.paramMap.get('inviteId') ?? '';
    this.inviteId.set(id);
    this.svc.clearDetail();
    void this.svc.loadDetail(id);
  }

  protected async onSubmit(): Promise<void> {
    const renderer = this._formRenderer();
    const currentInvite = this.svc.detail();
    if (!renderer || !currentInvite) return;

    if (!renderer.isValid()) {
      renderer.markAllTouched();
      return;
    }

    this.submitting.set(true);
    try {
      const ok = await this.svc.submit(currentInvite.id, renderer.answers());
      if (ok) this.submitted.set(true);
    } finally {
      this.submitting.set(false);
    }
  }
}
