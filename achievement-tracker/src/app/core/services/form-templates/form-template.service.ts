import { Injectable, Signal, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { CombinedGraphQLErrors } from '@apollo/client';
import { firstValueFrom } from 'rxjs';
import { FormTemplate, GqlFormTemplate } from '@core/types/form-template.types';
import { GET_FORM_TEMPLATES, GET_FORM_TEMPLATE } from '@graphql/queries/form-template.queries';
import {
  CREATE_FORM_TEMPLATE,
  UPDATE_FORM_TEMPLATE,
  PUBLISH_FORM_TEMPLATE,
  CREATE_FORM_TEMPLATE_VERSION,
  DELETE_FORM_TEMPLATE,
} from '@graphql/mutations/form-template.mutations';
import type {
  GetFormTemplatesResponse,
  GetFormTemplatesVars,
  GetFormTemplateResponse,
  CreateFormTemplateResponse,
  CreateFormTemplateVars,
  UpdateFormTemplateResponse,
  UpdateFormTemplateVars,
  PublishFormTemplateResponse,
  CreateFormTemplateVersionResponse,
  DeleteFormTemplateResponse,
} from '@core/types/form-template.types';
import { GqlWithId } from '@core/types/gql-page.types';
import { mapGqlQuestion } from './question.service';

const LOAD_ALL_PAGE_SIZE = 1000;

@Injectable({ providedIn: 'root' })
export class FormTemplateService {
  public readonly templates: Signal<FormTemplate[]>;
  public readonly loading: Signal<boolean>;

  private readonly _templates = signal<FormTemplate[]>([]);
  private readonly _loading = signal(false);
  private readonly apollo = inject(Apollo);

  constructor() {
    this.templates = this._templates.asReadonly();
    this.loading = this._loading.asReadonly();
    this.load();
  }

  public load(): void {
    this._loading.set(true);
    firstValueFrom(
      this.apollo.query<GetFormTemplatesResponse, GetFormTemplatesVars>({
        query: GET_FORM_TEMPLATES,
        variables: { input: { page: { page: 0, pageSize: LOAD_ALL_PAGE_SIZE } } },
        fetchPolicy: 'network-only',
        context: { silentForbidden: true },
      }),
    )
      .then(({ data }) => {
        if (!data) return;
        this._templates.set(data.formTemplates.content.map((t) => this.mapTemplate(t)));
      })
      .catch((error: unknown) => {
        if (
          CombinedGraphQLErrors.is(error) &&
          error.errors[0]?.extensions?.['classification'] === 'FORBIDDEN'
        ) {
          return;
        }
        // Apollo errorLink handles the toast
      })
      .finally(() => this._loading.set(false));
  }

  public async getById(id: string): Promise<FormTemplate> {
    const { data } = await firstValueFrom(
      this.apollo.query<GetFormTemplateResponse, GqlWithId>({
        query: GET_FORM_TEMPLATE,
        variables: { id },
        fetchPolicy: 'network-only',
      }),
    );
    return this.mapTemplate(data!.formTemplate);
  }

  public async create(title: string, description?: string): Promise<FormTemplate> {
    const result = await firstValueFrom(
      this.apollo.mutate<CreateFormTemplateResponse, CreateFormTemplateVars>({
        mutation: CREATE_FORM_TEMPLATE,
        variables: { input: { title, description } },
      }),
    );
    if (!result.data?.createFormTemplate) {
      throw new Error('Failed to create form template.');
    }
    const created = this.mapTemplate(result.data.createFormTemplate);
    this._templates.update((list) => [...list, created]);
    return created;
  }

  public async update(id: string, title?: string, description?: string): Promise<FormTemplate> {
    const result = await firstValueFrom(
      this.apollo.mutate<UpdateFormTemplateResponse, UpdateFormTemplateVars>({
        mutation: UPDATE_FORM_TEMPLATE,
        variables: { id, input: { title, description } },
      }),
    );
    if (!result.data?.updateFormTemplate) {
      throw new Error('Failed to update form template.');
    }
    const updated = this.mapTemplate(result.data.updateFormTemplate);
    this._templates.update((list) => list.map((t) => (t.id === id ? updated : t)));
    return updated;
  }

  public async publish(id: string): Promise<FormTemplate> {
    const result = await firstValueFrom(
      this.apollo.mutate<PublishFormTemplateResponse, GqlWithId>({
        mutation: PUBLISH_FORM_TEMPLATE,
        variables: { id },
      }),
    );
    if (!result.data?.publishFormTemplate) {
      throw new Error('Failed to publish form template.');
    }
    const published = this.mapTemplate(result.data.publishFormTemplate);
    this._templates.update((list) => list.map((t) => (t.id === id ? published : t)));
    return published;
  }

  public async createVersion(id: string): Promise<FormTemplate> {
    const result = await firstValueFrom(
      this.apollo.mutate<CreateFormTemplateVersionResponse, GqlWithId>({
        mutation: CREATE_FORM_TEMPLATE_VERSION,
        variables: { id },
      }),
    );
    if (!result.data?.createFormTemplateVersion) {
      throw new Error('Failed to create a new form template version.');
    }
    const version = this.mapTemplate(result.data.createFormTemplateVersion);
    this._templates.update((list) => [...list, version]);
    return version;
  }

  public async delete(id: string): Promise<void> {
    await firstValueFrom(
      this.apollo.mutate<DeleteFormTemplateResponse, GqlWithId>({
        mutation: DELETE_FORM_TEMPLATE,
        variables: { id },
      }),
    );
    this._templates.update((list) => list.filter((t) => t.id !== id));
  }

  private mapTemplate(gql: GqlFormTemplate): FormTemplate {
    return {
      id: gql.id,
      lineageId: gql.lineageId,
      parentVersionId: gql.parentVersion?.id ?? null,
      title: gql.title,
      description: gql.description,
      status: gql.status,
      version: gql.version,
      createdBy: gql.createdBy?.fullName ?? '',
      questions: (gql.questions ?? []).map(mapGqlQuestion),
      createdAt: gql.createdAt ?? '',
    };
  }
}
