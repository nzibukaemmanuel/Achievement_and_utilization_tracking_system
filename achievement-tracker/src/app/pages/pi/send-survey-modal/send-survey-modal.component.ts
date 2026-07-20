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
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { FormTemplateService } from '@core/services/form-templates/form-template.service';
import { StakeholdersService } from '@core/services/resources/stakeholders.service';
import { ToastService } from '@core/services/toast/toast.service';
import { SEND_FEEDBACK_SURVEY } from '@graphql/mutations/feedback-invite.mutations';
import type {
  SendFeedbackSurveyResponse,
  SendFeedbackSurveyVars,
} from '@core/types/feedback-invite.types';
import type { FilterOption } from '@core/types/filter-option.types';
import type { PiProject } from '@core/types/project.types';

@Component({
  selector: 'auts-send-survey-modal',
  imports: [ModalComponent, DropdownFilterComponent, SpinnerComponent],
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

  protected readonly selectedTemplateId = signal('');
  protected readonly sending = signal(false);
  protected readonly touched = signal(false);

  protected readonly publishedTemplates = computed(() =>
    this.templateService.templates().filter((t) => t.status === 'PUBLISHED'),
  );

  protected readonly templateOptions = computed((): FilterOption[] =>
    this.publishedTemplates().map((t) => ({ value: t.id, label: t.title })),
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
    if (!this.selectedTemplateId()) return 'Select a template to send.';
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
    if (!this.canSend()) return;
    this.sending.set(true);
    try {
      const result = await firstValueFrom(
        this.apollo.mutate<SendFeedbackSurveyResponse, SendFeedbackSurveyVars>({
          mutation: SEND_FEEDBACK_SURVEY,
          variables: {
            input: { piPeriodId: this.piPeriodId(), formTemplateId: this.selectedTemplateId() },
          },
        }),
      );
      if (result.data?.sendFeedbackSurvey) {
        this.toast.success(result.data.sendFeedbackSurvey.message);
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
