import { Injectable, Signal, inject, signal, computed } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import { GET_STAKEHOLDERS } from '@graphql/queries/stakeholder.queries';
import {
  CREATE_STAKEHOLDER,
  UPDATE_STAKEHOLDER,
  DELETE_STAKEHOLDER,
  ATTACH_STAKEHOLDER_TO_PROJECTS,
  DETACH_STAKEHOLDER_FROM_PROJECTS,
} from '@graphql/mutations/stakeholder.mutations';
import type {
  GetStakeholdersResponse,
  StakeholderPageInput,
  CreateStakeholderResponse,
  CreateStakeholderVars,
  UpdateStakeholderResponse,
  UpdateStakeholderVars,
  DeleteStakeholderResponse,
  DeleteStakeholderVars,
  AttachStakeholderToProjectsResponse,
  AttachStakeholderToProjectsVars,
  DetachStakeholderFromProjectsResponse,
  DetachStakeholderFromProjectsVars,
  GqlStakeholder,
  Stakeholder,
} from '@core/types/stakeholder.types';
import { usePagination } from '@helpers/pagination.utils';
import { createDuplicateEmailValidator } from '@helpers/email.validators';

const LARGE_PAGE = { page: 0, pageSize: 1000 };

@Injectable()
export class StakeholdersService {
  public readonly stakeholders: Signal<readonly Stakeholder[]>;
  public readonly loading: Signal<boolean>;

  public readonly searchQuery = signal('');
  public readonly showModal = signal(false);
  public readonly editingStakeholder = signal<Stakeholder | null>(null);
  public readonly pendingDeleteId = signal<string | null>(null);
  public readonly openMenuId = signal<string | null>(null);
  public readonly managingProjectsId = signal<string | null>(null);

  public readonly filteredStakeholders = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    return this.stakeholders().filter(
      (s) => !q || s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q),
    );
  });

  public readonly pagination = usePagination(this.filteredStakeholders);

  public readonly managingProjectsStakeholder = computed(
    () => this.stakeholders().find((s) => s.id === this.managingProjectsId()) ?? null,
  );

  /** Rejects an email already used by another stakeholder (excludes the one being edited). */
  public readonly emailValidator = computed(() => {
    const editingId = this.editingStakeholder()?.id;
    const others = this.stakeholders()
      .filter((s) => s.id !== editingId)
      .map((s) => s.email);
    return createDuplicateEmailValidator(others);
  });

  private readonly _stakeholders = signal<readonly Stakeholder[]>([]);
  private readonly _loading = signal(false);

  private readonly apollo = inject(Apollo);
  private readonly toast = inject(ToastService);

  constructor() {
    this.stakeholders = this._stakeholders.asReadonly();
    this.loading = this._loading.asReadonly();
  }

  public async load(): Promise<void> {
    this._loading.set(true);
    try {
      const result = await firstValueFrom(
        this.apollo.query<GetStakeholdersResponse, StakeholderPageInput>({
          query: GET_STAKEHOLDERS,
          variables: { input: { page: LARGE_PAGE } },
          fetchPolicy: 'network-only',
        }),
      );
      if (!result.data) return;
      this._stakeholders.set(result.data.stakeholders.content.map((s) => this.mapStakeholder(s)));
    } catch {
      // Apollo errorLink handles the toast
    } finally {
      this._loading.set(false);
    }
  }

  public async create(name: string, email: string): Promise<boolean> {
    try {
      const result = await firstValueFrom(
        this.apollo.mutate<CreateStakeholderResponse, CreateStakeholderVars>({
          mutation: CREATE_STAKEHOLDER,
          variables: { input: { name, email } },
        }),
      );
      if (!result.data?.createStakeholder) return false;
      const created = this.mapStakeholder(result.data.createStakeholder);
      this._stakeholders.update((list) => [...list, created]);
      this.toast.success('Stakeholder added successfully');
      return true;
    } catch {
      // Apollo errorLink handles the toast
      return false;
    }
  }

  public async update(id: string, name: string, email: string): Promise<boolean> {
    try {
      const result = await firstValueFrom(
        this.apollo.mutate<UpdateStakeholderResponse, UpdateStakeholderVars>({
          mutation: UPDATE_STAKEHOLDER,
          variables: { id, input: { name, email } },
        }),
      );
      if (!result.data?.updateStakeholder) return false;
      const updated = this.mapStakeholder(result.data.updateStakeholder);
      this._stakeholders.update((list) => list.map((s) => (s.id === id ? updated : s)));
      this.toast.success('Stakeholder updated successfully');
      return true;
    } catch {
      // Apollo errorLink handles the toast
      return false;
    }
  }

  public async delete(id: string): Promise<void> {
    try {
      await firstValueFrom(
        this.apollo.mutate<DeleteStakeholderResponse, DeleteStakeholderVars>({
          mutation: DELETE_STAKEHOLDER,
          variables: { id },
        }),
      );
      this._stakeholders.update((list) => list.filter((s) => s.id !== id));
      this.toast.success('Stakeholder deleted successfully');
    } catch {
      // Apollo errorLink handles the toast
    }
  }

  public async attachToProjects(stakeholderId: string, projectIds: string[]): Promise<boolean> {
    try {
      const result = await firstValueFrom(
        this.apollo.mutate<AttachStakeholderToProjectsResponse, AttachStakeholderToProjectsVars>({
          mutation: ATTACH_STAKEHOLDER_TO_PROJECTS,
          variables: { input: { stakeholderId, projectIds } },
        }),
      );
      if (!result.data?.attachStakeholderToProjects) return false;
      const updated = this.mapStakeholder(result.data.attachStakeholderToProjects);
      this._stakeholders.update((list) => list.map((s) => (s.id === stakeholderId ? updated : s)));
      return true;
    } catch {
      // Apollo errorLink handles the toast
      return false;
    }
  }

  public async detachFromProjects(stakeholderId: string, projectIds: string[]): Promise<boolean> {
    try {
      const result = await firstValueFrom(
        this.apollo.mutate<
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
      // Apollo errorLink handles the toast
      return false;
    }
  }

  public onSearch(value: string): void {
    this.searchQuery.set(value);
    this.pagination.reset();
  }

  public toggleMenu(id: string): void {
    this.openMenuId.update((current) => (current === id ? null : id));
  }

  public closeMenu(): void {
    this.openMenuId.set(null);
  }

  public openAddModal(): void {
    this.editingStakeholder.set(null);
    this.showModal.set(true);
  }

  public openEditModal(stakeholder: Stakeholder): void {
    this.editingStakeholder.set(stakeholder);
    this.showModal.set(true);
  }

  public closeModal(): void {
    this.showModal.set(false);
    this.editingStakeholder.set(null);
  }

  public async save(name: string, email: string): Promise<void> {
    const editing = this.editingStakeholder();
    const ok = editing
      ? await this.update(editing.id, name, email)
      : await this.create(name, email);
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
