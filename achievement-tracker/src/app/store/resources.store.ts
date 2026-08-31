import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { ProjectsService } from '@core/services/resources/projects.service';
import { EmployeesService } from '@core/services/resources/employees.service';
import { ClockItService } from '@core/services/resources/clock-it.service';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { StakeholdersService } from '@core/services/resources/stakeholders.service';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { FilterOption } from '@core/types/filter-option.types';
import { BonusEligibility } from '@core/types/project.types';
import { ResourcePageTab } from '@core/types/resource.types';
import { ResourcesState } from '@core/types/store.types';

export const ResourcesStore = signalStore(
  withState<ResourcesState>({
    clockItMonth: null,
    clockItYear: null,
    clockItProjectId: '',
    tabsLoaded: {
      projects: false,
      'clock-it': false,
      employees: false,
      'sonar-projects': false,
      stakeholders: false,
    },
  }),
  withComputed(() => {
    const projectsSvc = inject(ProjectsService);
    const employeesSvc = inject(EmployeesService);
    const clockItSvc = inject(ClockItService);
    const sonarProjectsSvc = inject(SonarProjectsService);
    const stakeholdersSvc = inject(StakeholdersService);

    return {
      allProjects: computed(() => projectsSvc.projects()),
      allEmployees: computed(() => employeesSvc.employees()),
      allClockItEntries: computed(() => clockItSvc.entries()),
      loading: computed(
        () =>
          projectsSvc.loading() ||
          employeesSvc.loading() ||
          clockItSvc.loading() ||
          sonarProjectsSvc.loadingInitial() ||
          stakeholdersSvc.loading(),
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
    const stakeholdersSvc = inject(StakeholdersService);
    const auditLogSvc = inject(AuditLogService);
    const toast = inject(ToastService);

    return {
      async loadTab(tab: ResourcePageTab): Promise<void> {
        const isFirstActivation = Object.values(store.tabsLoaded()).every((loaded) => !loaded);
        if (isFirstActivation) {
          void auditLogSvc.loadSyncDates();
        }

        if (store.tabsLoaded()[tab]) return;
        patchState(store, { tabsLoaded: { ...store.tabsLoaded(), [tab]: true } });

        try {
          switch (tab) {
            case 'projects':
              await Promise.all([projectsSvc.load(), projectsSvc.loadTablePage()]);
              break;
            case 'employees':
              await Promise.all([employeesSvc.load(), employeesSvc.loadTablePage()]);
              break;
            case 'clock-it':
              await clockItSvc.load({});
              break;
            case 'sonar-projects':
              await sonarProjectsSvc.load();
              break;
            case 'stakeholders':
              await Promise.all([stakeholdersSvc.load(), stakeholdersSvc.loadTablePage()]);
              break;
          }
        } catch {
          patchState(store, { tabsLoaded: { ...store.tabsLoaded(), [tab]: false } });
        }
      },

      async filterProjectsByType(type: string): Promise<void> {
        try {
          await projectsSvc.load(type);
        } catch {
          toast.error('Failed to filter projects.');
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
          toast.error('Failed to filter Clock-IT entries.');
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
          toast.error('Failed to sync Sonar projects.');
        }
      },
    };
  }),
);
