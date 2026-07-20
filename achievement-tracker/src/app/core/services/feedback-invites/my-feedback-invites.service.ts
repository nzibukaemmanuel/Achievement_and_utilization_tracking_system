import { Injectable, Signal, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { GET_MY_FEEDBACK_INVITES } from '@graphql/queries/feedback-invite.queries';
import type {
  GetMyFeedbackInvitesResponse,
  GqlFeedbackInvite,
  FeedbackInvite,
} from '@core/types/feedback-invite.types';

@Injectable({ providedIn: 'root' })
export class MyFeedbackInvitesService {
  public readonly invites: Signal<FeedbackInvite[]>;
  public readonly loading: Signal<boolean>;

  private readonly _invites = signal<FeedbackInvite[]>([]);
  private readonly _loading = signal(false);
  private readonly apollo = inject(Apollo);

  constructor() {
    this.invites = this._invites.asReadonly();
    this.loading = this._loading.asReadonly();
    this.load();
  }

  public load(): void {
    this._loading.set(true);
    firstValueFrom(
      this.apollo.query<GetMyFeedbackInvitesResponse>({
        query: GET_MY_FEEDBACK_INVITES,
        fetchPolicy: 'network-only',
      }),
    )
      .then(({ data }) => {
        if (!data) return;
        this._invites.set(data.myFeedbackInvites.map((invite) => this.mapInvite(invite)));
      })
      .catch(() => {
        // Apollo errorLink handles the toast
      })
      .finally(() => this._loading.set(false));
  }

  private mapInvite(gql: GqlFeedbackInvite): FeedbackInvite {
    return {
      id: gql.id,
      projectName: gql.project.name,
      piPeriodCode: gql.piPeriod.code,
      formTemplateId: gql.formTemplate.id,
      formTemplateTitle: gql.formTemplate.title,
      status: gql.status,
      sentAt: gql.sentAt,
    };
  }
}
