import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ModalComponent } from '@shared/ui-kit/modal/modal.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { FormTemplateService } from '@core/services/form-templates/form-template.service';
import { StakeholdersService } from '@core/services/resources/stakeholders.service';
import { ToastService } from '@core/services/toast/toast.service';
import { SEND_FEEDBACK_SURVEY } from '@graphql/mutations/feedback-invite.mutations';
import type {
  SendFeedbackSurveyResponse,
  SendFeedbackSurveyVars,
} from '@core/types/feedback-invite.types';
import type { PiProject } from '@core/types/project.types';

@Component({
  selector: 'auts-send-survey-modal',
  imports: [ModalComponent, SpinnerComponent, IconComponent],
  providers: [StakeholdersService],
  templateUrl: './send-survey-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SendSurveyModalComponent implements OnInit {
  public readonly piPeriodId = input.required<string>();
  public readonly projects = input.required<readonly PiProject[]>();

  public readonly closed = output<void>();

  protected readonly templateService = inject(FormTemplateService);
  protected readonly stakeholdersSvc = inject(StakeholdersService);
  private readonly apollo = inject(Apollo);
  private readonly toast = inject(ToastService);

  protected readonly sending = signal(false);
  protected readonly touched = signal(false);

  protected readonly activeTemplate = computed(
    () => this.templateService.templates().find((t) => t.isActive) ?? null,
  );

  protected readonly recipientBreakdown = computed(() =>
    this.projects().map((project) => ({
      project,
      count: this.stakeholdersSvc.stakeholders().filter((s) => s.projectIds.includes(project.id))
        .length,
    })),
  );

  protected readonly totalRecipients = computed(() =>
    this.recipientBreakdown().reduce((sum, row) => sum + row.count, 0),
  );

  protected readonly error = computed(() => {
    if (!this.activeTemplate()) {
      return 'No active template — activate one under Configuration → Feedback Templates first.';
    }
    if (this.totalRecipients() === 0) return 'No stakeholders on this PI can be notified yet.';
    return null;
  });

  protected readonly canSend = computed(() => this.error() === null);

  public ngOnInit(): void {
    this.templateService.load();
    this.stakeholdersSvc.load();
  }

  protected async onSend(): Promise<void> {
    this.touched.set(true);
    const template = this.activeTemplate();
    if (!this.canSend() || !template) return;
    this.sending.set(true);
    try {
      const result = await firstValueFrom(
        this.apollo.mutate<SendFeedbackSurveyResponse, SendFeedbackSurveyVars>({
          mutation: SEND_FEEDBACK_SURVEY,
          variables: {
            input: { piPeriodId: this.piPeriodId(), formTemplateId: template.id },
          },
        }),
      );
      if (result.data?.sendFeedbackSurvey) {
        const { message } = result.data.sendFeedbackSurvey;
        if (/^Sent 0 /.test(message)) {
          this.toast.info(message);
        } else {
          this.toast.success(message);
        }
        this.closed.emit();
      }
    } catch {
      // Apollo errorLink handles the toast
    } finally {
      this.sending.set(false);
    }
  }

  protected onCancel(): void {
    this.closed.emit();
  }
}
