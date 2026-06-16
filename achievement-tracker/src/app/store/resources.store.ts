import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { ProjectsService } from '@core/services/resources/projects.service';
import { EmployeesService } from '@core/services/resources/employees.service';
import { ClockItService } from '@core/services/resources/clock-it.service';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { FilterOption } from '@core/types/filter-option.types';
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
    tabsLoaded: { projects: false, 'clock-it': false, employees: false, 'sonar-projects': false },
  }),
  withComputed(() => {
    const projectsSvc = inject(ProjectsService);
    const employeesSvc = inject(EmployeesService);
    const clockItSvc = inject(ClockItService);
    const sonarProjectsSvc = inject(SonarProjectsService);

    return {
      allProjects: computed(() => projectsSvc.projects()),
      allEmployees: computed(() => employeesSvc.employees()),
      allClockItEntries: computed(() => clockItSvc.entries()),
      loading: computed(
        () =>
          projectsSvc.loading() ||
          employeesSvc.loading() ||
          clockItSvc.loading() ||
          sonarProjectsSvc.loading(),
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
    const sonarProjectsSvc = inject(SonarProjectsService);
    const auditLogSvc = inject(AuditLogService);
    const toast = inject(ToastService);
    const router = inject(Router);

    return {
      async activateTab(tab: ResourcePageTab): Promise<void> {
        patchState(store, { activeTab: tab });
        void router.navigate([], {
          queryParams: { tab },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });

        const isFirstActivation = Object.values(store.tabsLoaded()).every((loaded) => !loaded);
        if (isFirstActivation) {
          void auditLogSvc.loadSyncDates();
        }

        if (store.tabsLoaded()[tab]) return;
        patchState(store, { tabsLoaded: { ...store.tabsLoaded(), [tab]: true } });

        try {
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
            case 'sonar-projects':
              await sonarProjectsSvc.load();
              break;
          }
        } catch {
          // Roll back the loaded flag so the tab can be retried
          patchState(store, { tabsLoaded: { ...store.tabsLoaded(), [tab]: false } });
          toast.error('Failed to load data. Please try again.');
        }
      },

      async filterProjectsByType(type: string): Promise<void> {
        try {
          await projectsSvc.load(type);
        } catch {
          toast.error('Failed to filter projects.');
        }
      },

      async filterEmployeesBySeniority(seniorityLevel: string): Promise<void> {
        try {
          await employeesSvc.load(seniorityLevel);
        } catch {
          toast.error('Failed to filter employees.');
        }
      },

      async filterClockItByProject(projectId: string): Promise<void> {
        patchState(store, { clockItProjectId: projectId });
        try {
          await clockItSvc.load({
            projectId,
            month: store.clockItMonth(),
            year: store.clockItYear(),
          });
        } catch {
          toast.error('Failed to filter Clock-IT entries.');
        }
      },

      async filterClockItByPeriod(period: { month: number; year: number } | null): Promise<void> {
        patchState(store, {
          clockItMonth: period?.month ?? null,
          clockItYear: period?.year ?? null,
        });
        try {
          await clockItSvc.load({
            projectId: store.clockItProjectId(),
            month: period?.month ?? null,
            year: period?.year ?? null,
          });
        } catch {
          toast.error('Failed to filter Clock-IT by period.');
        }
      },

      async updateProjectBonusEligibility(
        projectId: string,
        eligibility: BonusEligibility,
      ): Promise<void> {
        try {
          await projectsSvc.updateBonusEligibility(projectId, eligibility);
        } catch {
          toast.error('Failed to update bonus eligibility.');
        }
      },

      async syncClockItData(): Promise<void> {
        try {
          await clockItSvc.syncClockEntries();
          void auditLogSvc.loadSyncDates();
        } catch {
          toast.error('Failed to sync Clock-IT data.');
        }
      },

      async syncResources(): Promise<void> {
        try {
          await projectsSvc.syncResources();
          void auditLogSvc.loadSyncDates();
        } catch {
          toast.error('Failed to sync resources.');
        }
      },

      async syncSonarProjects(): Promise<void> {
        try {
          await sonarProjectsSvc.sync();
        } catch {
          toast.error('Failed to sync Sonar Projects.');
        }
      },
    };
  }),
);
