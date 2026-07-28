import { inject, Injectable, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { PageMeta } from '@core/types/gql-page.types';
import { GET_FORM_RESPONSE, GET_FORM_RESPONSES } from '@graphql/queries/form-response.queries';
import type {
  Answer,
  FormResponse,
  GetFormResponseResponse,
  GetFormResponseVars,
  GetFormResponsesResponse,
  GetFormResponsesVars,
  GqlAnswer,
  GqlFormResponse,
} from '@core/types/form-response.types';

@Injectable({ providedIn: 'root' })
export class FormResponseService {
  private readonly _responses = signal<FormResponse[]>([]);
  private readonly _loading = signal(false);
  private readonly _meta = signal<PageMeta | null>(null);
  private readonly _detail = signal<FormResponse | null>(null);
  private readonly _detailLoading = signal(false);

  private readonly apollo = inject(Apollo);

  public readonly responses = this._responses.asReadonly();
  public readonly loading = this._loading.asReadonly();
  public readonly meta = this._meta.asReadonly();
  public readonly detail = this._detail.asReadonly();
  public readonly detailLoading = this._detailLoading.asReadonly();

  public async loadForTemplate(formTemplateId: string, page = 0, pageSize = 20): Promise<void> {
    this._loading.set(true);
    try {
      const { data } = await firstValueFrom(
        this.apollo.query<GetFormResponsesResponse, GetFormResponsesVars>({
          query: GET_FORM_RESPONSES,
          variables: { input: { formTemplateId, page: { page, pageSize } } },
          fetchPolicy: 'network-only',
        }),
      );
      if (!data) return;
      this._responses.set(data.formResponses.content.map(this.mapResponse));
      this._meta.set(data.formResponses.meta);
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
        this.apollo.query<GetFormResponseResponse, GetFormResponseVars>({
          query: GET_FORM_RESPONSE,
          variables: { id },
          fetchPolicy: 'network-only',
        }),
      );
      if (!data) return;
      this._detail.set(this.mapResponse(data.formResponse));
    } catch {
      // Apollo errorLink handles the toast
    } finally {
      this._detailLoading.set(false);
    }
  }

  public clearDetail(): void {
    this._detail.set(null);
  }

  private readonly mapResponse = (gql: GqlFormResponse): FormResponse => ({
    id: gql.id,
    formTemplateId: gql.formTemplate.id,
    formTemplateTitle: gql.formTemplate.title,
    projectId: gql.project.id,
    projectName: gql.project.name,
    piPeriodId: gql.piPeriod.id,
    piPeriodCode: gql.piPeriod.code,
    stakeholderId: gql.stakeholder.id,
    stakeholderName: gql.stakeholder.name,
    stakeholderEmail: gql.stakeholder.email,
    answers: gql.answers ? gql.answers.map(this.mapAnswer) : [],
    overallScore: gql.overallScore,
    createdAt: gql.createdAt,
  });

  private readonly mapAnswer = (gql: GqlAnswer): Answer => ({
    id: gql.id,
    question: gql.question,
    rowKey: gql.rowKey,
    value: gql.value,
  });
}
