import { Injectable, Signal, inject, signal, computed } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import type { Employee, ProjectAssignment } from '@core/types/employee.types';
import { GET_EMPLOYEES, GET_ASSIGNMENTS } from '@graphql/queries/resource.queries';
import { toInitials } from '@helpers/string.utils';
import type {
  GetEmployeesResponse,
  GetAssignmentsResponse,
  Assignment,
} from '@core/types/resource.types';
import { getPageButtonClasses, usePagination } from '@helpers/pagination.utils';
import { COUNTRY_FROM_BACKEND, SENIORITY_LEVEL_FROM_BACKEND } from '@core/data/resource.data';

const LARGE_PAGE = { page: 0, pageSize: 1000 };

function toProjectAssignment(a: Assignment): ProjectAssignment {
  return {
    projectName: a.project.name,
    status: a.status === 'ACTIVE' ? 'Active' : 'Completed',
    startDate: a.startDate ?? '',
    endDate: a.endDate ?? '',
    capacity: `${a.capacity}%`,
    billabilityStatus: a.billabilityStatus === 'BILLABLE' ? 'Billable' : 'Not Billable',
  };
}

@Injectable()
export class EmployeesService {
  public readonly employees: Signal<readonly Employee[]>;
  public readonly loading: Signal<boolean>;

  public readonly searchQuery = signal('');
  public readonly positionFilter = signal('');
  public readonly countryFilter = signal('');
  public readonly selectedEmployee = signal<Employee | null>(null);
  public readonly selectedEmployeeLoading: Signal<boolean>;

  public readonly filteredEmployees = computed(() => {
    const q = this.searchQuery().toLowerCase();
    const pos = this.positionFilter().toLowerCase();
    const country = this.countryFilter();
    return this.employees().filter((e) => {
      if (q && !e.name.toLowerCase().includes(q)) return false;
      if (pos && (e.position?.name ?? '').toLowerCase() !== pos) return false;
      if (country && e.country !== country) return false;
      return true;
    });
  });

  public readonly pagination = usePagination(this.filteredEmployees);

  private readonly _employees = signal<readonly Employee[]>([]);
  private readonly _loading = signal(false);
  private readonly _selectedEmployeeLoading = signal(false);

  private readonly _apollo = inject(Apollo);

  constructor() {
    this.employees = this._employees.asReadonly();
    this.loading = this._loading.asReadonly();
    this.selectedEmployeeLoading = this._selectedEmployeeLoading.asReadonly();
  }

  public async load(seniorityLevel?: string): Promise<void> {
    this._loading.set(true);
    try {
      const empResult = await firstValueFrom(
        this._apollo.query<GetEmployeesResponse>({
          query: GET_EMPLOYEES,
          variables: {
            input: {
              page: LARGE_PAGE,
              ...(seniorityLevel ? { seniorityLevel } : {}),
            },
          },
        }),
      );

      if (!empResult.data) return;

      this._employees.set(
        empResult.data.employees.content.map((e) => ({
          id: e.id,
          name: e.fullName,
          initials: toInitials(e.fullName),
          position: e.seniorityLevel
            ? {
                id: e.seniorityLevel.id,
                name: SENIORITY_LEVEL_FROM_BACKEND[e.seniorityLevel.name] ?? e.seniorityLevel.name,
              }
            : null,
          country: COUNTRY_FROM_BACKEND[e.country],
          projectAssignments: [],
        })),
      );
    } finally {
      this._loading.set(false);
    }
  }

  public onSearch(value: string): void {
    this.searchQuery.set(value);
    this.pagination.reset();
  }

  public onPositionFilter(value: string): void {
    this.positionFilter.set(value);
    this.pagination.reset();
  }

  public onCountryFilter(value: string): void {
    this.countryFilter.set(value);
    this.pagination.reset();
  }

  public async openEmployeeDetail(employee: Employee): Promise<void> {
    this.selectedEmployee.set(employee);
    this._selectedEmployeeLoading.set(true);
    try {
      const result = await firstValueFrom(
        this._apollo.query<GetAssignmentsResponse>({
          query: GET_ASSIGNMENTS,
          variables: { input: { page: LARGE_PAGE, employeeId: employee.id } },
        }),
      );
      if (this.selectedEmployee()?.id !== employee.id) return;
      const projectAssignments = (result.data?.assignments.content ?? []).map(toProjectAssignment);
      this.selectedEmployee.set({ ...employee, projectAssignments });
    } finally {
      this._selectedEmployeeLoading.set(false);
    }
  }

  public closeEmployeeDetail(): void {
    this.selectedEmployee.set(null);
  }

  public async getActiveAssignmentEmployeeCount(projectId: string): Promise<number> {
    const result = await firstValueFrom(
      this._apollo.query<GetAssignmentsResponse>({
        query: GET_ASSIGNMENTS,
        variables: { input: { page: LARGE_PAGE, filter: { projectId }, status: 'ACTIVE' } },
      }),
    );
    const content = result.data?.assignments.content ?? [];
    return new Set(content.map((a) => a.employee.id)).size;
  }

  public navigateToPage(pageNumber: number | '...'): void {
    if (typeof pageNumber === 'number') {
      this.pagination.goTo(pageNumber);
    }
  }

  public getPageButtonClasses(pageNumber: number): string {
    return getPageButtonClasses(this.pagination.currentPage(), pageNumber);
  }
}
