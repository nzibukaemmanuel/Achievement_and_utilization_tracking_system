import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { ResourceService } from '@core/services/resources/resource.service';
import type { BonusEligibility } from '@resources/types/project.types';
import type { ResourcePageTab } from '@resources/types/resource.types';
import type { FilterOption } from '@shared/types/filter-option';

type ResourcesState = {
  activeTab: ResourcePageTab;
  clockItMonth: number | null;
  clockItYear: number | null;
  clockItProjectId: string;
};

export const ResourcesStore = signalStore(
  withState<ResourcesState>({
    activeTab: 'projects',
    clockItMonth: null,
    clockItYear: null,
    clockItProjectId: '',
  }),
  withComputed(() => {
    const service = inject(ResourceService);

    return {
      allProjects: computed(() => service.allProjects()),
      allEmployees: computed(() => service.allEmployees()),
      allClockItEntries: computed(() => service.allClockItEntries()),
      loading: computed(() => service.loading()),
      clockItProjectOptions: computed((): FilterOption[] => [
        { value: '', label: 'All projects' },
        ...service.allProjects().map((p) => ({ value: p.id, label: p.name })),
      ]),
    };
  }),
  withMethods((store) => {
    const service = inject(ResourceService);

    return {
      async loadAll(): Promise<void> {
        await service.loadAll();
      },
      setActiveTab(tab: ResourcePageTab): void {
        patchState(store, { activeTab: tab });
      },
      async filterEmployeesBySeniority(seniorityLevel: string): Promise<void> {
        await service.loadEmployees(seniorityLevel);
      },
      async filterProjectsByType(type: string): Promise<void> {
        await service.loadProjects(type);
      },
      async filterClockItByProject(projectId: string): Promise<void> {
        patchState(store, { clockItProjectId: projectId });
        await service.loadClockItEntries({
          projectId,
          month: store.clockItMonth(),
          year: store.clockItYear(),
        });
      },
      async filterClockItByPeriod(period: { month: number; year: number } | null): Promise<void> {
        patchState(store, {
          clockItMonth: period?.month ?? null,
          clockItYear: period?.year ?? null,
        });
        await service.loadClockItEntries({
          projectId: store.clockItProjectId(),
          month: period?.month ?? null,
          year: period?.year ?? null,
        });
      },
      async updateProjectBonusEligibility(
        projectId: string,
        eligibility: BonusEligibility,
      ): Promise<void> {
        await service.updateProjectBonusEligibility(projectId, eligibility);
      },
      async syncClockItData(): Promise<void> {
        await service.syncClockItData();
      },
    };
  }),
  withHooks({
    onInit(store) {
      void store.loadAll();
    },
  }),
);
