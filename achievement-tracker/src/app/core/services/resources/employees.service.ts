import { Injectable, Signal, inject, signal, computed } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import type { Employee } from '@core/types/employee.types';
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

@Injectable()
export class EmployeesService {
  public readonly employees: Signal<readonly Employee[]>;
  public readonly loading: Signal<boolean>;
  public readonly assignments: Signal<readonly Assignment[]>;

  public readonly searchQuery = signal('');
  public readonly positionFilter = signal('');
  public readonly countryFilter = signal('');
  public readonly selectedEmployee = signal<Employee | null>(null);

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
  private readonly _assignments = signal<Assignment[]>([]);

  private readonly _apollo = inject(Apollo);

  constructor() {
    this.employees = this._employees.asReadonly();
    this.loading = this._loading.asReadonly();
    this.assignments = this._assignments.asReadonly();
  }

  public async load(seniorityLevel?: string): Promise<void> {
    this._loading.set(true);
    try {
      const [empResult, assignResult] = await Promise.all([
        firstValueFrom(
          this._apollo.query<GetEmployeesResponse>({
            query: GET_EMPLOYEES,
            variables: {
              input: {
                page: LARGE_PAGE,
                ...(seniorityLevel ? { seniorityLevel } : {}),
              },
            },
          }),
        ),
        this._assignments().length === 0
          ? firstValueFrom(
              this._apollo.query<GetAssignmentsResponse>({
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

      const assignmentsByEmployee = new Map<string, Employee['projectAssignments']>();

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

      this._employees.set(
        empResult.data.employees.content.map((e) => {
          const assignments = assignmentsByEmployee.get(e.id) ?? [];
          return {
            id: e.id,
            name: e.fullName,
            initials: toInitials(e.fullName),
            position: e.seniorityLevel
              ? {
                  id: e.seniorityLevel.id,
                  name:
                    SENIORITY_LEVEL_FROM_BACKEND[e.seniorityLevel.name] ?? e.seniorityLevel.name,
                }
              : null,
            country: COUNTRY_FROM_BACKEND[e.country],
            projectAssignments: assignments,
          };
        }),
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

  public openEmployeeDetail(employee: Employee): void {
    this.selectedEmployee.set(employee);
  }

  public closeEmployeeDetail(): void {
    this.selectedEmployee.set(null);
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
