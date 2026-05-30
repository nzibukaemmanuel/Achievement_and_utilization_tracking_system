import { Injectable, Signal, inject, signal, computed } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import {
  BONUS_ELIGIBILITY_FROM_BACKEND,
  BONUS_ELIGIBILITY_TO_BACKEND,
} from '@resources/data/resource-filter-options.data';
import type { BonusEligibility, Project } from '@resources/types/project.types';
import { GET_PROJECTS } from '@graphql/queries/resource.queries';
import { UPDATE_PROJECT_BONUS_ELIGIBILITY } from '@graphql/mutations/resource.mutations';
import type {
  GetProjectsResponse,
  UpdateProjectBonusEligibilityResponse,
  UpdateProjectBonusEligibilityVars,
  Project as GqlProject,
} from '@core/types/resource.types';
import { usePagination } from '@shared/utils/pagination.utils';

const LARGE_PAGE = { page: 0, pageSize: 1000 };

@Injectable()
export class ProjectsService {
  public readonly projects: Signal<readonly Project[]>;
  public readonly loading: Signal<boolean>;

  // UI state
  public readonly searchQuery = signal('');
  public readonly typeFilter = signal('');
  public readonly selectedProject = signal<Project | null>(null);
  public readonly openMenuProjectId = signal<string | null>(null);

  public readonly filteredProjects = computed(() => {
    const q = this.searchQuery().toLowerCase();
    return this.projects().filter((p) => !q || p.name.toLowerCase().includes(q));
  });

  public readonly pagination = usePagination(this.filteredProjects);

  private readonly _projects = signal<readonly Project[]>([]);
  private readonly _loading = signal(false);

  private readonly apollo = inject(Apollo);
  private readonly toast = inject(ToastService);

  constructor() {
    this.projects = this._projects.asReadonly();
    this.loading = this._loading.asReadonly();
  }

  public async load(type?: string): Promise<void> {
    this._loading.set(true);
    try {
      const result = await firstValueFrom(
        this.apollo.query<GetProjectsResponse>({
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
    } catch {
      this.toast.error('Failed to load projects.');
    } finally {
      this._loading.set(false);
    }
  }

  public async loadByPiPeriod(piPeriodId: string): Promise<void> {
    this._loading.set(true);
    try {
      const result = await firstValueFrom(
        this.apollo.query<GetProjectsResponse>({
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
    } catch {
      this.toast.error('Failed to load projects for this PI.');
    } finally {
      this._loading.set(false);
    }
  }

  public async getAllProjects(): Promise<Project[]> {
    try {
      const result = await firstValueFrom(
        this.apollo.query<GetProjectsResponse>({
          query: GET_PROJECTS,
          variables: {
            input: {
              page: LARGE_PAGE,
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (!result.data) return [];
      return result.data.projects.content.map((p) => this.mapProject(p));
    } catch {
      this.toast.error('Failed to fetch projects.');
      return [];
    }
  }

  public async updateBonusEligibility(
    projectId: string,
    eligibility: BonusEligibility,
  ): Promise<void> {
    try {
      const result = await firstValueFrom(
        this.apollo.mutate<
          UpdateProjectBonusEligibilityResponse,
          UpdateProjectBonusEligibilityVars
        >({
          mutation: UPDATE_PROJECT_BONUS_ELIGIBILITY,
          variables: {
            id: projectId,
            bonusEligibility: BONUS_ELIGIBILITY_TO_BACKEND[eligibility],
          },
        }),
      );
      if (result.data?.updateProjectBonusEligibility) {
        const updated = result.data.updateProjectBonusEligibility;
        const mapped =
          BONUS_ELIGIBILITY_FROM_BACKEND[updated.bonusEligibility ?? ''] ?? eligibility;
        this._projects.update((projects) =>
          projects.map((p) => (p.id === updated.id ? { ...p, bonusEligibility: mapped } : p)),
        );
      }
    } catch {
      this.toast.error('Failed to update bonus eligibility.');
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
    void this.updateBonusEligibility(projectId, eligibility);
    this.openMenuProjectId.set(null);
  }

  public closeBonusMenu(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-bonus-menu]')) {
      this.openMenuProjectId.set(null);
    }
  }

  private mapProject(p: GqlProject): Project {
    const mappedType = p.type?.toUpperCase() === 'CLIENT' ? 'Client' : 'Internal';
    return {
      id: p.id,
      name: p.name,
      clientName: p.clientName ?? undefined,
      projectType: mappedType,
      bonusEligibility: BONUS_ELIGIBILITY_FROM_BACKEND[p.bonusEligibility ?? ''] ?? 'Client',
      status: p.status === 'Active' || p.status === 'ACTIVE' ? 'Active' : 'Inactive',
    };
  }
}
