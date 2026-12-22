import { Injectable, Signal, inject, signal, computed } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import type { BillabilityStatus, Employee, ProjectAssignment } from '@core/types/employee.types';
import { GET_EMPLOYEES, GET_ASSIGNMENTS } from '@graphql/queries/resource.queries';
import { toInitials } from '@helpers/string.utils';
import type {
  GetEmployeesResponse,
  GetAssignmentsResponse,
  Assignment,
} from '@core/types/resource.types';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import type { PageMeta } from '@core/types/gql-page.types';
import {
  COUNTRY_FROM_BACKEND,
  COUNTRY_TO_BACKEND,
  SENIORITY_LEVEL_FROM_BACKEND,
} from '@core/data/resource.data';

const LARGE_PAGE = { page: 0, pageSize: 1000 };
const EMPTY_PAGE_META: PageMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };

// Backend stores free text: "Billable" | "Not_Billable" | null (not yet synced).
function toBillabilityStatus(value: string | null): BillabilityStatus {
  // The value comes from an external system, so ignore case, spaces, hyphens and underscores.
  switch (value?.toLowerCase().replace(/[^a-z]/g, '')) {
    case 'billable':
      return 'Billable';
    case 'notbillable':
    case 'nonbillable':
      return 'Not Billable';
    default:
      return 'Not Set';
  }
}

// Show the RMS status as it is: an assignment that is not ACTIVE is INACTIVE, not "completed".
function toProjectAssignment(a: Assignment): ProjectAssignment {
  return {
    id: a.id,
    projectName: a.project.name,
    status: a.status === 'ACTIVE' ? 'Active' : 'Inactive',
    startDate: a.startDate ?? '',
    endDate: a.endDate ?? '',
    capacity: `${a.capacity}%`,
    billabilityStatus: toBillabilityStatus(a.billabilityStatus),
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

  public readonly currentPage = signal(1);
  public readonly pageSize = signal(PAGE_SIZE);
  public readonly tableRows = signal<readonly Employee[]>([]);
  public readonly tableMeta = signal<PageMeta>(EMPTY_PAGE_META);
  public readonly tableLoading = signal(false);

  public readonly filteredEmployees = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return this.tableRows();
    const start = (this.currentPage() - 1) * this.pageSize();
    return this._searchResults()
      .filter((e) => e.name.toLowerCase().includes(q))
      .slice(start, start + this.pageSize());
  });

  public readonly totalElements = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return this.tableMeta().totalElements;
    return this._searchResults().filter((e) => e.name.toLowerCase().includes(q)).length;
  });

  public readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalElements() / this.pageSize())),
  );
  public readonly pageRangeEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.totalElements()),
  );
  public readonly pageNumbers = computed(() =>
    buildPageNumbers(this.totalPages(), this.currentPage()),
  );

  private readonly _employees = signal<readonly Employee[]>([]);
  private readonly _searchResults = signal<readonly Employee[]>([]);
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

      this._employees.set(empResult.data.employees.content.map((e) => this.mapEmployee(e)));
    } finally {
      this._loading.set(false);
    }
  }

  public async loadTablePage(): Promise<void> {
    this.tableLoading.set(true);
    try {
      const country = this.countryFilter()
        ? (COUNTRY_TO_BACKEND as Record<string, string>)[this.countryFilter()]
        : undefined;
      const result = await firstValueFrom(
        this._apollo.query<GetEmployeesResponse>({
          query: GET_EMPLOYEES,
          variables: {
            input: {
              page: { page: this.currentPage() - 1, pageSize: this.pageSize() },
              ...(this.positionFilter() ? { seniorityLevel: this.positionFilter() } : {}),
              ...(country ? { country } : {}),
            },
          },
        }),
      );
      if (!result.data) return;
      this.tableRows.set(result.data.employees.content.map((e) => this.mapEmployee(e)));
      this.tableMeta.set(result.data.employees.meta ?? EMPTY_PAGE_META);
    } finally {
      this.tableLoading.set(false);
    }
  }

  public async loadSearchResults(): Promise<void> {
    if (!this.searchQuery().trim()) {
      this._searchResults.set([]);
      return;
    }
    this.tableLoading.set(true);
    try {
      const country = this.countryFilter()
        ? (COUNTRY_TO_BACKEND as Record<string, string>)[this.countryFilter()]
        : undefined;
      const result = await firstValueFrom(
        this._apollo.query<GetEmployeesResponse>({
          query: GET_EMPLOYEES,
          variables: {
            input: {
              page: LARGE_PAGE,
              ...(this.positionFilter() ? { seniorityLevel: this.positionFilter() } : {}),
              ...(country ? { country } : {}),
            },
          },
        }),
      );
      if (!result.data) return;
      this._searchResults.set(result.data.employees.content.map((e) => this.mapEmployee(e)));
    } finally {
      this.tableLoading.set(false);
    }
  }

  public onSearch(value: string): void {
    this.searchQuery.set(value);
    this.currentPage.set(1);
    void this.loadSearchResults();
  }

  public onPositionFilter(value: string): void {
    this.positionFilter.set(value);
    this.currentPage.set(1);
    void this.loadTablePage();
    if (this.searchQuery().trim()) void this.loadSearchResults();
  }

  public onCountryFilter(value: string): void {
    this.countryFilter.set(value);
    this.currentPage.set(1);
    void this.loadTablePage();
    if (this.searchQuery().trim()) void this.loadSearchResults();
  }

  public goToPage(page: number): void {
    this.currentPage.set(page);
    if (!this.searchQuery().trim()) void this.loadTablePage();
  }

  public nextPage(): void {
    const next = Math.min(this.currentPage() + 1, this.totalPages());
    if (next === this.currentPage()) return;
    this.currentPage.set(next);
    if (!this.searchQuery().trim()) void this.loadTablePage();
  }

  public prevPage(): void {
    const prev = Math.max(this.currentPage() - 1, 1);
    if (prev === this.currentPage()) return;
    this.currentPage.set(prev);
    if (!this.searchQuery().trim()) void this.loadTablePage();
  }

  public setPageSize(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
    if (!this.searchQuery().trim()) void this.loadTablePage();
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

  private mapEmployee(e: {
    id: string;
    fullName: string;
    seniorityLevel: { id: string; name: string } | null;
    country: string;
  }): Employee {
    return {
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
    };
  }
}
