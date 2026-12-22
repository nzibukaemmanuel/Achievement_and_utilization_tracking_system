import { TestBed } from '@angular/core/testing';
import { signal, type Signal, type WritableSignal } from '@angular/core';
import { EmployeesTabComponent } from './employees-tab.component';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { EmployeesService } from '@core/services/resources/employees.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import type { Employee } from '@core/types/employee.types';

const makeEmployee = (overrides: Partial<Employee> = {}): Employee => ({
  id: 'e-1',
  name: 'Alice Boateng',
  initials: 'AB',
  position: { id: 'sl-ex', name: 'Expert' },
  country: 'Ghana',
  projectAssignments: [],
  ...overrides,
});

interface MockEmployeesSvc {
  employees: WritableSignal<readonly Employee[]>;
  loading: WritableSignal<boolean>;
  searchQuery: WritableSignal<string>;
  positionFilter: WritableSignal<string>;
  countryFilter: WritableSignal<string>;
  selectedEmployee: WritableSignal<Employee | null>;
  selectedEmployeeLoading: WritableSignal<boolean>;
  tableRows: WritableSignal<readonly Employee[]>;
  filteredEmployees: Signal<readonly Employee[]>;
  currentPage: WritableSignal<number>;
  pageSize: WritableSignal<number>;
  tableMeta: WritableSignal<{ totalElements: number; totalPages: number; currentPage: number }>;
  totalElements: Signal<number>;
  totalPages: Signal<number>;
  pageRangeEnd: Signal<number>;
  pageNumbers: Signal<(number | '...')[]>;
  load: ReturnType<typeof vi.fn>;
  onSearch: ReturnType<typeof vi.fn>;
  onPositionFilter: ReturnType<typeof vi.fn>;
  onCountryFilter: ReturnType<typeof vi.fn>;
  openEmployeeDetail: ReturnType<typeof vi.fn>;
  closeEmployeeDetail: ReturnType<typeof vi.fn>;
  goToPage: ReturnType<typeof vi.fn>;
  nextPage: ReturnType<typeof vi.fn>;
  prevPage: ReturnType<typeof vi.fn>;
}

describe('EmployeesTabComponent', () => {
  let mockSvc: MockEmployeesSvc;
  let projectsSyncing: WritableSignal<boolean>;

  const create = (employees: Employee[] = []) => {
    mockSvc.employees.set(employees);
    mockSvc.filteredEmployees = signal(employees);
    const fixture = TestBed.createComponent(EmployeesTabComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    projectsSyncing = signal(false);
    const employees = signal<readonly Employee[]>([]);
    const filteredEmployees = signal<readonly Employee[]>([]);
    mockSvc = {
      employees,
      loading: signal(false),
      searchQuery: signal(''),
      positionFilter: signal(''),
      countryFilter: signal(''),
      selectedEmployee: signal<Employee | null>(null),
      selectedEmployeeLoading: signal(false),
      tableRows: signal<readonly Employee[]>([]),
      filteredEmployees,
      currentPage: signal(1),
      pageSize: signal(10),
      tableMeta: signal({ totalElements: 0, totalPages: 1, currentPage: 0 }),
      totalElements: signal(0),
      totalPages: signal(1),
      pageRangeEnd: signal(0),
      pageNumbers: signal([1]),
      load: vi.fn().mockResolvedValue(undefined),
      onSearch: vi.fn(),
      onPositionFilter: vi.fn(),
      onCountryFilter: vi.fn(),
      openEmployeeDetail: vi.fn(),
      closeEmployeeDetail: vi.fn(),
      goToPage: vi.fn(),
      nextPage: vi.fn(),
      prevPage: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [EmployeesTabComponent],
      providers: [
        { provide: EmployeesService, useValue: mockSvc },
        { provide: ProjectsService, useValue: { syncing: projectsSyncing } },
        {
          provide: AuditLogService,
          useValue: {
            syncState: signal({
              lastResourceSyncDate: null,
              lastClockItSyncDate: null,
              lastSonarSyncDate: null,
              resourceSyncSummary: null,
              clockItSyncSummary: null,
              sonarSyncSummary: null,
            }),
          },
        },
      ],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders without errors', () => {
    expect(() => create()).not.toThrow();
  });

  it('shows the loading overlay while employees are syncing', () => {
    const fixture = create([makeEmployee()]);
    expect(fixture.nativeElement.querySelector('auts-spinner')).toBeNull();
    projectsSyncing.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('auts-spinner')).not.toBeNull();
  });

  it('shows the spinner instead of the empty state while syncing an empty list', () => {
    projectsSyncing.set(true);
    const fixture = create([]);
    expect(fixture.nativeElement.querySelector('auts-empty-state')).toBeNull();
    expect(fixture.nativeElement.querySelector('auts-spinner')).not.toBeNull();
  });

  it('exposes svc for template binding', () => {
    const fixture = create([makeEmployee()]);
    expect(fixture.componentInstance['svc']).toBe(mockSvc);
  });
});
