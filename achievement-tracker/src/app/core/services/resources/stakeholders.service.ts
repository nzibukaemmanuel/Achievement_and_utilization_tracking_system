import { Injectable, Signal, inject, signal, computed } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import { GET_STAKEHOLDERS } from '@graphql/queries/stakeholder.queries';
import {
  CREATE_STAKEHOLDER,
  DELETE_STAKEHOLDER,
  ATTACH_STAKEHOLDER_TO_PROJECTS,
  DETACH_STAKEHOLDER_FROM_PROJECTS,
} from '@graphql/mutations/stakeholder.mutations';
import type {
  GetStakeholdersResponse,
  StakeholderPageInput,
  CreateStakeholderResponse,
  CreateStakeholderVars,
  DeleteStakeholderResponse,
  DeleteStakeholderVars,
  AttachStakeholderToProjectsResponse,
  AttachStakeholderToProjectsVars,
  DetachStakeholderFromProjectsResponse,
  DetachStakeholderFromProjectsVars,
  GqlStakeholder,
  Stakeholder,
} from '@core/types/stakeholder.types';
import type { PageMeta } from '@core/types/gql-page.types';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import { createDuplicateEmailValidator } from '@helpers/email.validators';

const LARGE_PAGE = { page: 0, pageSize: 1000 };
const EMPTY_PAGE_META: PageMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };

@Injectable()
export class StakeholdersService {
  public readonly stakeholders: Signal<readonly Stakeholder[]>;
  public readonly loading: Signal<boolean>;

  public readonly searchQuery = signal('');
  public readonly showModal = signal(false);
  public readonly pendingDeleteId = signal<string | null>(null);
  public readonly openMenuId = signal<string | null>(null);
  public readonly managingProjectsId = signal<string | null>(null);

  public readonly currentPage = signal(1);
  public readonly pageSize = signal(PAGE_SIZE);
  public readonly tableRows = signal<readonly Stakeholder[]>([]);
  public readonly tableMeta = signal<PageMeta>(EMPTY_PAGE_META);
  public readonly tableLoading = signal(false);

  public readonly totalPages = computed(() => Math.max(1, this.tableMeta().totalPages));
  public readonly pageRangeEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.tableMeta().totalElements),
  );
  public readonly pageNumbers = computed(() =>
    buildPageNumbers(this.totalPages(), this.currentPage()),
  );

  public readonly managingProjectsStakeholder = computed(
    () => this.stakeholders().find((s) => s.id === this.managingProjectsId()) ?? null,
  );

  public readonly emailValidator = computed(() =>
    createDuplicateEmailValidator(this.stakeholders().map((s) => s.email)),
  );

  private readonly _stakeholders = signal<readonly Stakeholder[]>([]);
  private readonly _loading = signal(false);

  private readonly _apollo = inject(Apollo);
  private readonly _toast = inject(ToastService);

  constructor() {
    this.stakeholders = this._stakeholders.asReadonly();
    this.loading = this._loading.asReadonly();
  }

  public async load(): Promise<void> {
    this._loading.set(true);
    try {
      const result = await firstValueFrom(
        this._apollo.query<GetStakeholdersResponse, StakeholderPageInput>({
          query: GET_STAKEHOLDERS,
          variables: { input: { page: LARGE_PAGE } },
          fetchPolicy: 'network-only',
        }),
      );
      if (!result.data) return;
      this._stakeholders.set(result.data.stakeholders.content.map((s) => this.mapStakeholder(s)));
    } catch {
      this._toast.error('Failed to load stakeholders.');
    } finally {
      this._loading.set(false);
    }
  }

  public async loadTablePage(): Promise<void> {
    this.tableLoading.set(true);
    try {
      const result = await firstValueFrom(
        this._apollo.query<GetStakeholdersResponse, StakeholderPageInput>({
          query: GET_STAKEHOLDERS,
          variables: {
            input: {
              name: this.searchQuery() || undefined,
              page: { page: this.currentPage() - 1, pageSize: this.pageSize() },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (!result.data) return;
      this.tableRows.set(result.data.stakeholders.content.map((s) => this.mapStakeholder(s)));
      this.tableMeta.set(result.data.stakeholders.meta);
    } catch {
      this._toast.error('Failed to load stakeholders.');
    } finally {
      this.tableLoading.set(false);
    }
  }

  public async create(email: string): Promise<boolean> {
    try {
      const result = await firstValueFrom(
        this._apollo.mutate<CreateStakeholderResponse, CreateStakeholderVars>({
          mutation: CREATE_STAKEHOLDER,
          variables: { input: { email } },
        }),
      );
      if (!result.data?.createStakeholder) return false;
      const created = this.mapStakeholder(result.data.createStakeholder);
      this._stakeholders.update((list) => [created, ...list]);
      this._toast.success('Stakeholder added successfully');
      void this.loadTablePage();
      return true;
    } catch {
      return false;
    }
  }

  public async delete(id: string): Promise<void> {
    try {
      await firstValueFrom(
        this._apollo.mutate<DeleteStakeholderResponse, DeleteStakeholderVars>({
          mutation: DELETE_STAKEHOLDER,
          variables: { id },
        }),
      );
      this._stakeholders.update((list) => list.filter((s) => s.id !== id));
      this._toast.success('Stakeholder deleted successfully');
      void this.loadTablePage();
    } catch {
      this._toast.error('Failed to delete stakeholder.');
    }
  }

  public async attachToProjects(stakeholderId: string, projectIds: string[]): Promise<boolean> {
    try {
      const result = await firstValueFrom(
        this._apollo.mutate<AttachStakeholderToProjectsResponse, AttachStakeholderToProjectsVars>({
          mutation: ATTACH_STAKEHOLDER_TO_PROJECTS,
          variables: { input: { stakeholderId, projectIds } },
        }),
      );
      if (!result.data?.attachStakeholderToProjects) return false;
      const updated = this.mapStakeholder(result.data.attachStakeholderToProjects);
      this._stakeholders.update((list) => list.map((s) => (s.id === stakeholderId ? updated : s)));
      return true;
    } catch {
      return false;
    }
  }

  public async detachFromProjects(stakeholderId: string, projectIds: string[]): Promise<boolean> {
    try {
      const result = await firstValueFrom(
        this._apollo.mutate<
          DetachStakeholderFromProjectsResponse,
          DetachStakeholderFromProjectsVars
        >({
          mutation: DETACH_STAKEHOLDER_FROM_PROJECTS,
          variables: { input: { stakeholderId, projectIds } },
        }),
      );
      if (!result.data?.detachStakeholderFromProjects) return false;
      const updated = this.mapStakeholder(result.data.detachStakeholderFromProjects);
      this._stakeholders.update((list) => list.map((s) => (s.id === stakeholderId ? updated : s)));
      return true;
    } catch {
      return false;
    }
  }

  public onSearch(value: string): void {
    this.searchQuery.set(value);
    this.currentPage.set(1);
    void this.loadTablePage();
  }

  public goToPage(page: number): void {
    this.currentPage.set(page);
    void this.loadTablePage();
  }

  public nextPage(): void {
    const next = Math.min(this.currentPage() + 1, this.totalPages());
    if (next === this.currentPage()) return;
    this.currentPage.set(next);
    void this.loadTablePage();
  }

  public prevPage(): void {
    const prev = Math.max(this.currentPage() - 1, 1);
    if (prev === this.currentPage()) return;
    this.currentPage.set(prev);
    void this.loadTablePage();
  }

  public setPageSize(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
    void this.loadTablePage();
  }

  public toggleMenu(id: string): void {
    this.openMenuId.update((current) => (current === id ? null : id));
  }

  public closeMenu(): void {
    this.openMenuId.set(null);
  }

  public openAddModal(): void {
    this.showModal.set(true);
  }

  public closeModal(): void {
    this.showModal.set(false);
  }

  public async save(email: string): Promise<void> {
    const ok = await this.create(email);
    if (ok) this.closeModal();
  }

  public openDeleteConfirm(id: string): void {
    this.pendingDeleteId.set(id);
  }

  public cancelDelete(): void {
    this.pendingDeleteId.set(null);
  }

  public async confirmDelete(): Promise<void> {
    const id = this.pendingDeleteId();
    this.pendingDeleteId.set(null);
    if (!id) return;
    await this.delete(id);
  }

  public openManageProjects(id: string): void {
    this.managingProjectsId.set(id);
  }

  public closeManageProjects(): void {
    this.managingProjectsId.set(null);
  }

  private mapStakeholder(gql: GqlStakeholder): Stakeholder {
    return {
      id: gql.id,
      name: gql.name,
      email: gql.email,
      projectIds: gql.projects.map((p) => p.id),
    };
  }
}
