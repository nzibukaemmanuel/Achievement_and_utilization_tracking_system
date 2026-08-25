import { TestBed } from '@angular/core/testing';
import { signal, type Signal, type WritableSignal } from '@angular/core';
import { EmployeesTabComponent } from './employees-tab.component';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { EmployeesService } from '@core/services/resources/employees.service';
import type { Employee } from '@core/types/employee.types';
import { usePagination } from '@helpers/pagination.utils';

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
  filteredEmployees: Signal<readonly Employee[]>;
  pagination: ReturnType<typeof usePagination>;
  load: ReturnType<typeof vi.fn>;
  onSearch: ReturnType<typeof vi.fn>;
  onPositionFilter: ReturnType<typeof vi.fn>;
  onCountryFilter: ReturnType<typeof vi.fn>;
  openEmployeeDetail: ReturnType<typeof vi.fn>;
  closeEmployeeDetail: ReturnType<typeof vi.fn>;
  navigateToPage: ReturnType<typeof vi.fn>;
  getPageButtonClasses: ReturnType<typeof vi.fn>;
}

describe('EmployeesTabComponent', () => {
  let mockSvc: MockEmployeesSvc;

  const create = (employees: Employee[] = []) => {
    mockSvc.employees.set(employees);
    mockSvc.filteredEmployees = signal(employees);
    const fixture = TestBed.createComponent(EmployeesTabComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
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
      filteredEmployees,
      pagination: usePagination(filteredEmployees as unknown as Signal<Employee[]>),
      load: vi.fn().mockResolvedValue(undefined),
      onSearch: vi.fn(),
      onPositionFilter: vi.fn(),
      onCountryFilter: vi.fn(),
      openEmployeeDetail: vi.fn(),
      closeEmployeeDetail: vi.fn(),
      navigateToPage: vi.fn(),
      getPageButtonClasses: vi.fn().mockReturnValue(''),
    };

    TestBed.configureTestingModule({
      imports: [EmployeesTabComponent],
      providers: [
        { provide: EmployeesService, useValue: mockSvc },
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

  it('exposes svc for template binding', () => {
    const fixture = create([makeEmployee()]);
    expect(fixture.componentInstance['svc']).toBe(mockSvc);
  });
});
