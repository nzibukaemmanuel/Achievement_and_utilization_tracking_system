import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { ProjectsService } from '@core/services/resources/projects.service';
import { EmployeesService } from '@core/services/resources/employees.service';
import { ClockItService } from '@core/services/resources/clock-it.service';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import type { FilterOption } from '@shared/types/filter-option';
import { BonusEligibility } from '@core/types/project.types';
import { ResourcePageTab } from '@core/types/resource.types';

type ResourcesState = {
  activeTab: ResourcePageTab;
  clockItMonth: number | null;
  clockItYear: number | null;
  clockItProjectId: string;
  tabsLoaded: Record<ResourcePageTab, boolean>;
};

export const ResourcesStore = signalStore(
  withState<ResourcesState>({
    activeTab: 'projects',
    clockItMonth: null,
    clockItYear: null,
    clockItProjectId: '',
    tabsLoaded: { projects: false, 'clock-it': false, employees: false },
  }),
  withComputed(() => {
    const projectsSvc = inject(ProjectsService);
    const employeesSvc = inject(EmployeesService);
    const clockItSvc = inject(ClockItService);

    return {
      allProjects: computed(() => projectsSvc.projects()),
      allEmployees: computed(() => employeesSvc.employees()),
      allClockItEntries: computed(() => clockItSvc.entries()),
      loading: computed(
        () => projectsSvc.loading() || employeesSvc.loading() || clockItSvc.loading(),
      ),
      clockItProjectOptions: computed((): FilterOption[] => [
        { value: '', label: 'All projects' },
        ...projectsSvc.projects().map((p) => ({ value: p.id, label: p.name })),
      ]),
    };
  }),

  withMethods((store) => {
    const projectsSvc = inject(ProjectsService);
    const employeesSvc = inject(EmployeesService);
    const clockItSvc = inject(ClockItService);
    const auditLogSvc = inject(AuditLogService);

    return {
      async activateTab(tab: ResourcePageTab): Promise<void> {
        patchState(store, { activeTab: tab });

        const isFirstActivation = Object.values(store.tabsLoaded()).every((loaded) => !loaded);
        if (isFirstActivation) {
          void auditLogSvc.loadSyncDates();
        }

        if (store.tabsLoaded()[tab]) return;
        patchState(store, { tabsLoaded: { ...store.tabsLoaded(), [tab]: true } });
        switch (tab) {
          case 'projects':
            await projectsSvc.load();
            break;
          case 'employees':
            await employeesSvc.load();
            break;
          case 'clock-it':
            await clockItSvc.load({});
            break;
        }
      },
      async filterProjectsByType(type: string): Promise<void> {
        await projectsSvc.load(type);
      },
      async filterEmployeesBySeniority(seniorityLevel: string): Promise<void> {
        await employeesSvc.load(seniorityLevel);
      },
      async filterClockItByProject(projectId: string): Promise<void> {
        patchState(store, { clockItProjectId: projectId });
        await clockItSvc.load({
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
        await clockItSvc.load({
          projectId: store.clockItProjectId(),
          month: period?.month ?? null,
          year: period?.year ?? null,
        });
      },
      async updateProjectBonusEligibility(
        projectId: string,
        eligibility: BonusEligibility,
      ): Promise<void> {
        await projectsSvc.updateBonusEligibility(projectId, eligibility);
      },
      async syncClockItData(): Promise<void> {
        await clockItSvc.syncClockEntries();
        void auditLogSvc.loadSyncDates();
      },
      async syncResources(): Promise<void> {
        await projectsSvc.syncResources();
        void auditLogSvc.loadSyncDates();
      },
    };
  }),
);
