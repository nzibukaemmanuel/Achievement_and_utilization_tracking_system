import { Injectable, Signal, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import {
  GET_MY_FEEDBACK_INVITE,
  GET_MY_FEEDBACK_INVITES,
} from '@graphql/queries/feedback-invite.queries';
import { SUBMIT_FEEDBACK_RESPONSE } from '@graphql/mutations/feedback-invite.mutations';
import type {
  GetMyFeedbackInviteResponse,
  GetMyFeedbackInviteVars,
  GetMyFeedbackInvitesResponse,
  GqlFeedbackInvite,
  FeedbackInvite,
  SubmitFeedbackResponseResponse,
  SubmitFeedbackResponseVars,
} from '@core/types/feedback-invite.types';
import type { AnswerInput } from '@core/types/form-response.types';

@Injectable({ providedIn: 'root' })
export class MyFeedbackInvitesService {
  public readonly invites: Signal<FeedbackInvite[]>;
  public readonly loading: Signal<boolean>;

  private readonly _invites = signal<FeedbackInvite[]>([]);
  private readonly _loading = signal(false);
  private readonly _detail = signal<FeedbackInvite | null>(null);
  private readonly _detailLoading = signal(false);
  private readonly apollo = inject(Apollo);

  public readonly detail: Signal<FeedbackInvite | null>;
  public readonly detailLoading: Signal<boolean>;

  constructor() {
    this.invites = this._invites.asReadonly();
    this.loading = this._loading.asReadonly();
    this.detail = this._detail.asReadonly();
    this.detailLoading = this._detailLoading.asReadonly();
  }

  public async load(): Promise<void> {
    this._loading.set(true);
    try {
      const { data } = await firstValueFrom(
        this.apollo.query<GetMyFeedbackInvitesResponse>({
          query: GET_MY_FEEDBACK_INVITES,
          fetchPolicy: 'network-only',
        }),
      );
      if (!data) return;
      this._invites.set(data.myFeedbackInvites.map((invite) => this.mapInvite(invite)));
    } catch {
      // Apollo errorLink handles the toast
    } finally {
      this._loading.set(false);
    }
  }

  public async loadDetail(id: string): Promise<void> {
    this._detailLoading.set(true);
    try {
      const { data } = await firstValueFrom(
        this.apollo.query<GetMyFeedbackInviteResponse, GetMyFeedbackInviteVars>({
          query: GET_MY_FEEDBACK_INVITE,
          variables: { id },
          fetchPolicy: 'network-only',
        }),
      );
      if (!data) return;
      this._detail.set(this.mapInvite(data.myFeedbackInvite));
    } catch {
      // Apollo errorLink handles the toast
    } finally {
      this._detailLoading.set(false);
    }
  }

  public clearDetail(): void {
    this._detail.set(null);
  }

  public async submit(feedbackInviteId: string, answers: AnswerInput[]): Promise<boolean> {
    try {
      const result = await firstValueFrom(
        this.apollo.mutate<SubmitFeedbackResponseResponse, SubmitFeedbackResponseVars>({
          mutation: SUBMIT_FEEDBACK_RESPONSE,
          variables: { input: { feedbackInviteId, answers } },
        }),
      );
      if (!result.data?.submitFeedbackResponse) return false;
      this._invites.update((list) =>
        list.map((invite) =>
          invite.id === feedbackInviteId ? { ...invite, status: 'SUBMITTED' } : invite,
        ),
      );
      return true;
    } catch {
      // Apollo errorLink handles the toast
      return false;
    }
  }

  private mapInvite(gql: GqlFeedbackInvite): FeedbackInvite {
    return {
      id: gql.id,
      projectName: gql.project.name,
      piPeriodCode: gql.piPeriod.code,
      piPeriodStartDate: gql.piPeriod.startDate,
      piPeriodEndDate: gql.piPeriod.endDate,
      formTemplateId: gql.formTemplate.id,
      formTemplateTitle: gql.formTemplate.title,
      status: gql.status,
      sentAt: gql.sentAt,
      questions: gql.formTemplate.questions ?? [],
    };
  }
}
