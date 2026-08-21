import { Injectable, Signal, inject, signal, computed } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import { GET_PROJECTS } from '@graphql/queries/resource.queries';
import { LIST_PI_PERIODS } from '@graphql/queries/pi.queries';
import {
  UPDATE_PROJECT_BONUS_ELIGIBILITY,
  SYNC_RESOURCES,
} from '@graphql/mutations/resource.mutations';
import type {
  GetProjectsResponse,
  UpdateProjectBonusEligibilityResponse,
  UpdateProjectBonusEligibilityVars,
  SyncResourcesResponse,
  ProjectPageInput,
} from '@core/types/resource.types';
import type { ListPiPeriodsResponse } from '@core/types/pi.types';
import { usePagination } from '@helpers/pagination.utils';
import { BonusEligibility, Project, ProjectPiHistoryItem } from '@core/types/project.types';
import {
  BONUS_ELIGIBILITY_FROM_BACKEND,
  BONUS_ELIGIBILITY_TO_BACKEND,
} from '@core/data/resource.data';

const LARGE_PAGE = { page: 0, pageSize: 1000 };

@Injectable()
export class ProjectsService {
  public readonly projects: Signal<readonly Project[]>;
  public readonly loading: Signal<boolean>;
  public readonly piHistory: Signal<readonly ProjectPiHistoryItem[]>;
  public readonly piHistoryLoading: Signal<boolean>;

  public readonly searchQuery = signal('');
  public readonly typeFilter = signal('');
  public readonly dateFromFilter = signal<Date | null>(null);
  public readonly dateToFilter = signal<Date | null>(null);
  public readonly openMenuProjectId = signal<string | null>(null);
  public readonly selectedProject = signal<Project | null>(null);

  public readonly filteredProjects = computed(() => {
    const q = this.searchQuery().toLowerCase();
    const from = this._toIsoDate(this.dateFromFilter());
    const to = this._toIsoDate(this.dateToFilter());
    return this.projects().filter((p) => {
      if (q && !p.name.toLowerCase().includes(q)) return false;
      if (from && (!p.startDate || p.startDate < from)) return false;
      if (to && (!p.endDate || p.endDate > to)) return false;
      return true;
    });
  });

  public readonly pagination = usePagination(this.filteredProjects);

  private readonly _projects = signal<readonly Project[]>([]);
  private readonly _loading = signal(false);
  private readonly _piHistory = signal<readonly ProjectPiHistoryItem[]>([]);
  private readonly _piHistoryLoading = signal(false);

  private readonly _apollo = inject(Apollo);
  private readonly _toast = inject(ToastService);

  constructor() {
    this.projects = this._projects.asReadonly();
    this.loading = this._loading.asReadonly();
    this.piHistory = this._piHistory.asReadonly();
    this.piHistoryLoading = this._piHistoryLoading.asReadonly();
  }

  public async load(type?: string): Promise<void> {
    this._loading.set(true);
    try {
      const result = await firstValueFrom(
        this._apollo.query<GetProjectsResponse>({
          query: GET_PROJECTS,
          variables: {
            input: {
              page: LARGE_PAGE,
              ...(type ? { type: type.toUpperCase() } : {}),
            },
          },
        }),
      );
      if (!result.data) return;
      this._projects.set(result.data.projects.content.map((p) => this.mapProject(p)));
    } finally {
      this._loading.set(false);
    }
  }

  public async loadByPiPeriod(piPeriodId: string): Promise<void> {
    this._loading.set(true);
    try {
      const result = await firstValueFrom(
        this._apollo.query<GetProjectsResponse>({
          query: GET_PROJECTS,
          variables: {
            input: {
              page: LARGE_PAGE,
              filter: { periodId: piPeriodId },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (!result.data) return;
      this._projects.set(result.data.projects.content.map((p) => this.mapProject(p)));
    } finally {
      this._loading.set(false);
    }
  }

  public async ensureProjectsLoaded(): Promise<void> {
    if (this._projects().length === 0) await this.load();
  }

  public async loadPiHistory(projectId: string): Promise<void> {
    this._piHistoryLoading.set(true);
    try {
      const periodsResult = await firstValueFrom(
        this._apollo.query<ListPiPeriodsResponse>({
          query: LIST_PI_PERIODS,
          variables: { input: { page: LARGE_PAGE } },
        }),
      );
      const periods = periodsResult.data?.piPeriods.content ?? [];

      const matches = await Promise.all(
        periods.map(async (period): Promise<ProjectPiHistoryItem | null> => {
          const result = await firstValueFrom(
            this._apollo.query<GetProjectsResponse>({
              query: GET_PROJECTS,
              variables: {
                input: { page: LARGE_PAGE, filter: { periodId: period.id } },
              },
              fetchPolicy: 'network-only',
            }),
          );
          const includesProject = (result.data?.projects.content ?? []).some(
            (p) => p.id === projectId,
          );
          return includesProject
            ? { id: period.id, code: period.code, status: String(period.status) }
            : null;
        }),
      );

      this._piHistory.set(matches.filter((m): m is ProjectPiHistoryItem => m !== null));
    } finally {
      this._piHistoryLoading.set(false);
    }
  }

  public async getAllProjects(input?: ProjectPageInput): Promise<Project[]> {
    try {
      const result = await firstValueFrom(
        this._apollo.query<GetProjectsResponse>({
          query: GET_PROJECTS,
          variables: {
            input: input ?? {
              page: LARGE_PAGE,
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (!result.data) return [];
      return result.data.projects.content.map((p) => this.mapProject(p));
    } catch {
      return [];
    }
  }

  public async updateBonusEligibility(
    projectId: string,
    eligibility: BonusEligibility,
  ): Promise<void> {
    const result = await firstValueFrom(
      this._apollo.mutate<UpdateProjectBonusEligibilityResponse, UpdateProjectBonusEligibilityVars>(
        {
          mutation: UPDATE_PROJECT_BONUS_ELIGIBILITY,
          variables: {
            id: projectId,
            bonusEligibility: BONUS_ELIGIBILITY_TO_BACKEND[eligibility],
          },
        },
      ),
    );
    if (result.data?.updateProjectBonusEligibility) {
      const updated = result.data.updateProjectBonusEligibility;
      const mapped = BONUS_ELIGIBILITY_FROM_BACKEND[updated.bonusEligibility ?? ''] ?? eligibility;
      this._projects.update((projects) =>
        projects.map((p) => (p.id === updated.id ? { ...p, bonusEligibility: mapped } : p)),
      );
      this._toast.success(`Bonus eligibility updated successfully to ${eligibility}.`);
    }
  }

  public async syncResources(): Promise<void> {
    this._loading.set(true);
    try {
      await firstValueFrom(
        this._apollo.mutate<SyncResourcesResponse>({
          mutation: SYNC_RESOURCES,
        }),
      );
      await this.load();
      this._toast.success('Resources synced successfully.');
    } finally {
      this._loading.set(false);
    }
  }

  public onSearch(value: string): void {
    this.searchQuery.set(value);
    this.pagination.reset();
  }

  public onTypeFilter(value: string): void {
    this.typeFilter.set(value);
    this.pagination.reset();
    void this.load(value);
  }

  public onDateFromFilter(date: Date | null): void {
    this.dateFromFilter.set(date);
    this.pagination.reset();
  }

  public onDateToFilter(date: Date | null): void {
    this.dateToFilter.set(date);
    this.pagination.reset();
  }

  public openProjectDetail(project: Project): void {
    this.selectedProject.set(project);
  }

  public closeProjectDetail(): void {
    this.selectedProject.set(null);
  }

  public toggleBonusMenu(projectId: string): void {
    this.openMenuProjectId.update((id) => (id === projectId ? null : projectId));
  }

  public selectBonusEligibility(projectId: string, eligibility: BonusEligibility): void {
    const project = this._projects().find((p) => p.id === projectId);
    if (project?.type === 'Internal' && eligibility !== 'Internal Approved') return;
    void this.updateBonusEligibility(projectId, eligibility);
    this.openMenuProjectId.set(null);
  }

  public closeBonusMenu(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-bonus-menu]')) {
      this.openMenuProjectId.set(null);
    }
  }

  private _toIsoDate(d: Date | null): string | null {
    if (!d) return null;
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  private mapProject(p: Project): Project {
    const mappedType = p.type?.toUpperCase() === 'EXTERNAL' ? 'External' : 'Internal';
    return {
      id: p.id,
      name: p.name,
      clientName: p.clientName ?? undefined,
      type: mappedType,
      bonusEligibility: BONUS_ELIGIBILITY_FROM_BACKEND[p.bonusEligibility ?? ''] ?? '-',
      status: p.status === 'Active' || p.status === 'ACTIVE' ? 'Active' : 'Inactive',
      startDate: p.startDate ?? undefined,
      endDate: p.endDate ?? undefined,
    };
  }
}
