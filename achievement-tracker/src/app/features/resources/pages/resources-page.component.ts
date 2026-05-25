import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ButtonComponent } from '@shared/components/button/button.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { ClockItTabComponent } from '@resources/components/clock-it-tab/clock-it-tab.component';
import { EmployeesTabComponent } from '@resources/components/employees-tab/employees-tab.component';
import { ProjectsTabComponent } from '@resources/components/projects-tab/projects-tab.component';
import {
  RESOURCE_PAGE_TABS,
  BONUS_ELIGIBILITY_FROM_BACKEND,
  BONUS_ELIGIBILITY_TO_BACKEND,
} from '@resources/data/resource-filter-options.data';
import type { BonusEligibility, Project } from '@resources/types/project.types';
import type { Employee, EmployeePosition } from '@resources/types/employee.types';
import type { ClockItEntry } from '@resources/types/clock-it.types';
import type { ResourcePageTab } from '@resources/types/resource.types';
import type { FilterOption } from '@shared/types/filter-option';
import { ToastService } from '@core/services/toast.service';
import {
  GET_EMPLOYEES,
  GET_ASSIGNMENTS,
  GET_PROJECTS,
  GET_CLOCK_IT_ENTRIES,
  GET_PI_PERIODS,
  UPDATE_PROJECT_BONUS_ELIGIBILITY,
  SYNC_CLOCK_IT_ENTRIES,
  type GetEmployeesResponse,
  type GetAssignmentsResponse,
  type GetProjectsResponse,
  type GetClockItEntriesResponse,
  type GetPiPeriodsResponse,
  type UpdateProjectBonusEligibilityResponse,
  type UpdateProjectBonusEligibilityVars,
  type SyncClockItEntriesVars,
  type GqlAssignment,
} from '@resources/graphql/resources.operations';

const LARGE_PAGE = { page: 0, pageSize: 1000 };

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

@Component({
  selector: 'auts-resources-page',
  imports: [
    ButtonComponent,
    SpinnerComponent,
    ClockItTabComponent,
    EmployeesTabComponent,
    ProjectsTabComponent,
  ],
  templateUrl: './resources-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResourcesPageComponent implements OnInit {
  protected readonly activeTab = signal<ResourcePageTab>('projects');
  protected readonly allProjects = signal<readonly Project[]>([]);
  protected readonly allClockItEntries = signal<readonly ClockItEntry[]>([]);
  protected readonly allEmployees = signal<readonly Employee[]>([]);
  protected readonly loading = signal(false);
  protected readonly resourcePageTabs = RESOURCE_PAGE_TABS;

  // Project options for the clock-it project filter dropdown
  protected readonly clockItProjectOptions = computed((): FilterOption[] => [
    { value: '', label: 'All projects' },
    ...this.allProjects().map((p) => ({ value: p.id, label: p.name })),
  ]);

  // Active filter state (sent to backend on re-fetch)
  private readonly employeeSeniorityFilter = signal('');
  private readonly projectTypeFilter = signal('');
  private readonly clockItProjectId = signal('');
  private readonly clockItMonth = signal<number | null>(null);
  private readonly clockItYear = signal<number | null>(null);

  // Cached assignments — loaded once, reused across employee re-fetches
  private readonly _assignments = signal<GqlAssignment[]>([]);

  private readonly apollo = inject(Apollo);
  private readonly toast = inject(ToastService);

  public ngOnInit(): void {
    this.loading.set(true);
    Promise.all([this.loadProjects(), this.loadEmployees(), this.loadClockItEntries()]).finally(
      () => this.loading.set(false),
    );
  }

  protected setActiveTab(tab: ResourcePageTab): void {
    this.activeTab.set(tab);
  }

  protected onSeniorityFilterChange(seniorityLevel: string): void {
    this.employeeSeniorityFilter.set(seniorityLevel);
    this.loadEmployees();
  }

  protected onProjectTypeFilterChange(type: string): void {
    this.projectTypeFilter.set(type);
    this.loadProjects();
  }

  protected onClockItProjectFilterChange(projectId: string): void {
    this.clockItProjectId.set(projectId);
    this.loadClockItEntries();
  }

  protected onClockItPeriodFilterChange(period: { month: number; year: number } | null): void {
    this.clockItMonth.set(period?.month ?? null);
    this.clockItYear.set(period?.year ?? null);
    this.loadClockItEntries();
  }

  protected async updateProjectBonusEligibility(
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
          variables: { id: projectId, bonusEligibility: BONUS_ELIGIBILITY_TO_BACKEND[eligibility] },
        }),
      );
      if (result.data?.updateProjectBonusEligibility) {
        const updated = result.data.updateProjectBonusEligibility;
        const mapped =
          BONUS_ELIGIBILITY_FROM_BACKEND[updated.bonusEligibility ?? ''] ?? eligibility;
        this.allProjects.update((projects) =>
          projects.map((p) => (p.id === updated.id ? { ...p, bonusEligibility: mapped } : p)),
        );
      }
    } catch {
      this.toast.error('Failed to update bonus eligibility.');
    }
  }

  protected async syncClockItData(): Promise<void> {
    try {
      const activePeriodId = await this.fetchActivePiPeriodId();
      if (!activePeriodId) {
        this.toast.error('No active PI period found. Cannot sync Clock-IT data.');
        return;
      }
      await firstValueFrom(
        this.apollo.mutate<unknown, SyncClockItEntriesVars>({
          mutation: SYNC_CLOCK_IT_ENTRIES,
          variables: { piPeriodId: activePeriodId },
        }),
      );
      await this.loadClockItEntries();
      this.toast.success('Clock-IT data synced successfully.');
    } catch {
      this.toast.error('Failed to sync Clock-IT data.');
    }
  }

  private async fetchActivePiPeriodId(): Promise<string | null> {
    const result = await firstValueFrom(
      this.apollo.query<GetPiPeriodsResponse>({
        query: GET_PI_PERIODS,
        variables: { input: LARGE_PAGE },
      }),
    );
    const active = result.data?.piPeriods?.content?.find((p) => p.isActive);
    return active?.id ?? null;
  }

  private async loadProjects(): Promise<void> {
    try {
      const type = this.projectTypeFilter();
      const result = await firstValueFrom(
        this.apollo.query<GetProjectsResponse>({
          query: GET_PROJECTS,
          variables: {
            input: {
              page: LARGE_PAGE,
              ...(type ? { type } : {}),
            },
          },
        }),
      );
      if (!result.data) return;
      this.allProjects.set(result.data.projects.content.map((p) => this.mapProject(p)));
    } catch {
      this.toast.error('Failed to load projects.');
    }
  }

  private async loadEmployees(): Promise<void> {
    try {
      const seniorityLevel = this.employeeSeniorityFilter();
      const [empResult, assignResult] = await Promise.all([
        firstValueFrom(
          this.apollo.query<GetEmployeesResponse>({
            query: GET_EMPLOYEES,
            variables: {
              input: {
                page: LARGE_PAGE,
                ...(seniorityLevel ? { seniorityLevel } : {}),
              },
            },
          }),
        ),
        // Only re-fetch assignments on the initial load (signal is empty)
        this._assignments().length === 0
          ? firstValueFrom(
              this.apollo.query<GetAssignmentsResponse>({
                query: GET_ASSIGNMENTS,
                variables: { input: { page: LARGE_PAGE } },
              }),
            )
          : Promise.resolve(null),
      ]);

      if (!empResult.data) return;

      if (assignResult?.data) {
        this._assignments.set(assignResult.data.assignments.content);
      }

      const assignmentsByEmployee = new Map<
        string,
        {
          projectName: string;
          status: 'Active' | 'Completed';
          startDate: string;
          endDate: string;
          capacity: string;
          billabilityStatus: 'Billable' | 'Not Billable';
        }[]
      >();

      for (const a of this._assignments()) {
        const list = assignmentsByEmployee.get(a.employee.id) ?? [];
        list.push({
          projectName: a.project.name,
          status: a.status === 'ACTIVE' ? 'Active' : 'Completed',
          startDate: a.startDate ?? '',
          endDate: a.endDate ?? '',
          capacity: String(a.capacity),
          billabilityStatus: a.billabilityStatus === 'BILLABLE' ? 'Billable' : 'Not Billable',
        });
        assignmentsByEmployee.set(a.employee.id, list);
      }

      this.allEmployees.set(
        empResult.data.employees.content.map((e) => {
          const assignments = assignmentsByEmployee.get(e.id) ?? [];
          const isBillable = assignments.some((a) => a.billabilityStatus === 'Billable');
          return {
            id: e.id,
            name: e.fullName,
            initials: this.toInitials(e.fullName),
            position: (e.seniorityLevel ?? '') as EmployeePosition,
            isBillable,
            projectAssignments: assignments,
          };
        }),
      );
    } catch {
      this.toast.error('Failed to load employees.');
    }
  }

  private async loadClockItEntries(): Promise<void> {
    try {
      const projectId = this.clockItProjectId();
      const month = this.clockItMonth();
      const year = this.clockItYear();
      const result = await firstValueFrom(
        this.apollo.query<GetClockItEntriesResponse>({
          query: GET_CLOCK_IT_ENTRIES,
          variables: {
            input: {
              page: LARGE_PAGE,
              ...(projectId ? { projectId } : {}),
              ...(month !== null ? { month } : {}),
              ...(year !== null ? { year } : {}),
            },
          },
        }),
      );
      if (!result.data) return;
      this.allClockItEntries.set(
        result.data.clockitEntries.content.map((e) => ({
          id: e.id,
          employeeName: e.employee.fullName,
          employeeInitials: this.toInitials(e.employee.fullName),
          projectName: e.project.name,
          period: `${MONTH_NAMES[e.periodMonth - 1]}-${e.periodYear}`,
        })),
      );
    } catch {
      this.toast.error('Failed to load Clock-IT entries.');
    }
  }

  private mapProject(p: {
    id: string;
    name: string;
    clientName: string | null;
    type: string | null;
    bonusEligibility: string | null;
    status: string | null;
  }): Project {
    return {
      id: p.id,
      name: p.name,
      clientName: p.clientName ?? undefined,
      projectType: (p.type === 'Client' ? 'Client' : 'Internal') as Project['projectType'],
      bonusEligibility: BONUS_ELIGIBILITY_FROM_BACKEND[p.bonusEligibility ?? ''] ?? 'Client',
      status: (p.status === 'Active' || p.status === 'ACTIVE'
        ? 'Active'
        : 'Inactive') as Project['status'],
    };
  }

  private toInitials(fullName: string): string {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return parts[0].substring(0, 2).toUpperCase();
  }
}
