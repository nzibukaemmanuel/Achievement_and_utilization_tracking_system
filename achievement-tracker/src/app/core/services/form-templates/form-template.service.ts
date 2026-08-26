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
  ACTIVATE_FORM_TEMPLATE,
  DEACTIVATE_FORM_TEMPLATE,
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
  ActivateFormTemplateResponse,
  DeactivateFormTemplateResponse,
  DeleteFormTemplateResponse,
} from '@core/types/form-template.types';
import { GqlWithId, PageMeta } from '@core/types/gql-page.types';
import { mapGqlQuestion } from './question.service';

const LOAD_ALL_PAGE_SIZE = 1000;
const EMPTY_PAGE_META: PageMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };

@Injectable({ providedIn: 'root' })
export class FormTemplateService {
  public readonly templates: Signal<FormTemplate[]>;
  public readonly loading: Signal<boolean>;

  public readonly tableRows = signal<FormTemplate[]>([]);
  public readonly tableMeta = signal<PageMeta>(EMPTY_PAGE_META);
  public readonly tableLoading = signal(false);

  private readonly _templates = signal<FormTemplate[]>([]);
  private readonly _loading = signal(false);
  private readonly _hasLoaded = signal(false);
  private readonly _apollo = inject(Apollo);

  constructor() {
    this.templates = this._templates.asReadonly();
    this.loading = this._loading.asReadonly();
    this.load();
  }

  public async loadTablePage(params: {
    page: number;
    pageSize: number;
    title?: string;
    status?: 'DRAFT' | 'PUBLISHED';
    isActive?: boolean;
  }): Promise<void> {
    this.tableLoading.set(true);
    try {
      const { data } = await firstValueFrom(
        this._apollo.query<GetFormTemplatesResponse, GetFormTemplatesVars>({
          query: GET_FORM_TEMPLATES,
          variables: {
            input: {
              title: params.title,
              status: params.status,
              isActive: params.isActive,
              page: { page: params.page - 1, pageSize: params.pageSize },
            },
          },
          fetchPolicy: 'network-only',
          context: { silentForbidden: true },
        }),
      );
      if (!data) return;
      this.tableRows.set(data.formTemplates.content.map((t) => this.mapTemplate(t)));
      this.tableMeta.set(data.formTemplates.meta);
    } catch (error: unknown) {
      if (
        CombinedGraphQLErrors.is(error) &&
        error.errors[0]?.extensions?.['classification'] === 'FORBIDDEN'
      ) {
        return;
      }
    } finally {
      this.tableLoading.set(false);
    }
  }

  public loadIfNeeded(): void {
    if (this._hasLoaded()) return;
    this.load();
  }

  public load(filters: { isActive?: boolean } = {}): void {
    this._loading.set(true);
    firstValueFrom(
      this._apollo.query<GetFormTemplatesResponse, GetFormTemplatesVars>({
        query: GET_FORM_TEMPLATES,
        variables: {
          input: {
            isActive: filters.isActive,
            page: { page: 0, pageSize: LOAD_ALL_PAGE_SIZE },
          },
        },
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
      })
      .finally(() => {
        this._loading.set(false);
        this._hasLoaded.set(true);
      });
  }

  public async getById(id: string): Promise<FormTemplate> {
    const { data } = await firstValueFrom(
      this._apollo.query<GetFormTemplateResponse, GqlWithId>({
        query: GET_FORM_TEMPLATE,
        variables: { id },
        fetchPolicy: 'network-only',
      }),
    );
    return this.mapTemplate(data!.formTemplate);
  }

  public async create(title: string, description?: string): Promise<FormTemplate> {
    const result = await firstValueFrom(
      this._apollo.mutate<CreateFormTemplateResponse, CreateFormTemplateVars>({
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
      this._apollo.mutate<UpdateFormTemplateResponse, UpdateFormTemplateVars>({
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
      this._apollo.mutate<PublishFormTemplateResponse, GqlWithId>({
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
      this._apollo.mutate<CreateFormTemplateVersionResponse, GqlWithId>({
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

  public async activate(id: string): Promise<FormTemplate> {
    const result = await firstValueFrom(
      this._apollo.mutate<ActivateFormTemplateResponse, GqlWithId>({
        mutation: ACTIVATE_FORM_TEMPLATE,
        variables: { id },
      }),
    );
    if (!result.data?.activateFormTemplate) {
      throw new Error('Failed to activate form template.');
    }
    const activated = this.mapTemplate(result.data.activateFormTemplate);
    this._templates.update((list) =>
      list.map((t) => (t.id === id ? activated : { ...t, isActive: false })),
    );
    return activated;
  }

  public async deactivate(id: string): Promise<FormTemplate> {
    const result = await firstValueFrom(
      this._apollo.mutate<DeactivateFormTemplateResponse, GqlWithId>({
        mutation: DEACTIVATE_FORM_TEMPLATE,
        variables: { id },
      }),
    );
    if (!result.data?.deactivateFormTemplate) {
      throw new Error('Failed to deactivate form template.');
    }
    const deactivated = this.mapTemplate(result.data.deactivateFormTemplate);
    this._templates.update((list) => list.map((t) => (t.id === id ? deactivated : t)));
    return deactivated;
  }

  public async delete(id: string): Promise<void> {
    await firstValueFrom(
      this._apollo.mutate<DeleteFormTemplateResponse, GqlWithId>({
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
      isActive: gql.isActive,
      createdBy: gql.createdBy?.fullName ?? '',
      questions: (gql.questions ?? []).map(mapGqlQuestion),
      createdAt: gql.createdAt ?? '',
    };
  }
}
