import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { ToastService } from '@core/services/toast/toast.service';
import { EmployeesService } from './employees.service';

const makeEmployee = (
  id: string,
  fullName: string,
  seniorityLevelName = 'MID',
  country = 'GHANA',
) => ({
  id,
  fullName,
  seniorityLevel: { id: `sl-${seniorityLevelName}`, name: seniorityLevelName },
  country,
});

const makeAssignment = (employeeId: string) => ({
  employee: { id: employeeId },
  project: { name: 'Alpha' },
  status: 'ACTIVE',
  startDate: '2025-01-01',
  endDate: '2025-06-30',
  capacity: 100,
  billabilityStatus: 'BILLABLE',
});

const queueAssignmentsResponse = (
  mockApollo: { query: ReturnType<typeof vi.fn> },
  assignmentsData: unknown,
) => {
  mockApollo.query.mockReturnValueOnce(of({ data: { assignments: { content: assignmentsData } } }));
};

describe('EmployeesService', () => {
  let service: EmployeesService;
  let mockApollo: { query: ReturnType<typeof vi.fn> };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  const setup = (employeesData: unknown = []) => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: vi.fn().mockReturnValueOnce(of({ data: { employees: { content: employeesData } } })),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        EmployeesService,
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    service = TestBed.inject(EmployeesService);
  };

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('initialises with empty employees', () => {
    setup();
    expect(service.employees()).toEqual([]);
  });

  it('initialises loading as false', () => {
    setup();
    expect(service.loading()).toBe(false);
  });

  describe('load', () => {
    it('populates employees from the GraphQL response', async () => {
      setup([makeEmployee('e-1', 'Alice Smith')]);
      await service.load();
      expect(service.employees().length).toBe(1);
      expect(service.employees()[0].name).toBe('Alice Smith');
      expect(service.employees()[0].initials).toBe('AS');
    });

    it('derives two-character initials for single-word names', async () => {
      setup([makeEmployee('e-1', 'Madonna')]);
      await service.load();
      expect(service.employees()[0].initials).toBe('MA');
    });

    it('maps country from backend GHANA value', async () => {
      setup([makeEmployee('e-1', 'Alice Smith', 'MID', 'GHANA')]);
      await service.load();
      expect(service.employees()[0].country).toBe('Ghana');
    });

    it('maps country from backend RWANDA value', async () => {
      setup([makeEmployee('e-1', 'Alice Smith', 'MID', 'RWANDA')]);
      await service.load();
      expect(service.employees()[0].country).toBe('Rwanda');
    });

    it('leaves projectAssignments empty — details are fetched lazily on demand', async () => {
      setup([makeEmployee('e-1', 'Alice Smith')]);
      await service.load();
      expect(service.employees()[0].projectAssignments).toEqual([]);
    });

    it('only queries employees — no upfront bulk assignments fetch', async () => {
      setup([makeEmployee('e-1', 'Alice Smith')]);
      await service.load();
      expect(mockApollo.query).toHaveBeenCalledTimes(1);
    });

    it('propagates the error on failure', async () => {
      TestBed.resetTestingModule();
      mockApollo = {
        query: vi.fn().mockReturnValue({
          subscribe: (o: { error: (e: Error) => void }) => {
            o.error(new Error('fail'));
            return { unsubscribe: vi.fn() };
          },
        }),
      };
      mockToast = { success: vi.fn(), error: vi.fn() };
      TestBed.configureTestingModule({
        providers: [
          EmployeesService,
          { provide: Apollo, useValue: mockApollo },
          { provide: ToastService, useValue: mockToast },
        ],
      });
      service = TestBed.inject(EmployeesService);
      await expect(service.load()).rejects.toThrow('fail');
    });
  });

  describe('onSearch', () => {
    it('sets the searchQuery signal', () => {
      setup();
      service.onSearch('Alice');
      expect(service.searchQuery()).toBe('Alice');
    });

    it('filters employees by search term', async () => {
      setup([makeEmployee('e-1', 'Alice Smith'), makeEmployee('e-2', 'Bob Jones')]);
      await service.load();
      service.onSearch('alice');
      expect(service.filteredEmployees().length).toBe(1);
      expect(service.filteredEmployees()[0].name).toBe('Alice Smith');
    });
  });

  describe('onPositionFilter', () => {
    it('sets the positionFilter signal', () => {
      setup();
      service.onPositionFilter('SENIOR');
      expect(service.positionFilter()).toBe('SENIOR');
    });
  });

  describe('onCountryFilter', () => {
    it('sets the countryFilter signal', () => {
      setup();
      service.onCountryFilter('GHANA');
      expect(service.countryFilter()).toBe('GHANA');
    });

    it('filters employees by country', async () => {
      setup([
        makeEmployee('e-1', 'Alice Smith', 'MID', 'GHANA'),
        makeEmployee('e-2', 'Bob Jones', 'MID', 'RWANDA'),
      ]);
      await service.load();
      service.onCountryFilter('Ghana');
      expect(service.filteredEmployees().length).toBe(1);
      expect(service.filteredEmployees()[0].name).toBe('Alice Smith');
    });
  });

  describe('openEmployeeDetail / closeEmployeeDetail', () => {
    it('openEmployeeDetail sets selectedEmployee immediately', async () => {
      setup([makeEmployee('e-1', 'Alice Smith')]);
      await service.load();
      queueAssignmentsResponse(mockApollo, []);
      void service.openEmployeeDetail(service.employees()[0]);
      expect(service.selectedEmployee()?.name).toBe('Alice Smith');
    });

    it('fetches assignments scoped to the employee id via the assignments query', async () => {
      setup([makeEmployee('e-1', 'Alice Smith')]);
      await service.load();
      queueAssignmentsResponse(mockApollo, [makeAssignment('e-1')]);
      await service.openEmployeeDetail(service.employees()[0]);

      const lastCall = mockApollo.query.mock.calls[mockApollo.query.mock.calls.length - 1][0];
      expect(lastCall.variables.input.employeeId).toBe('e-1');
      expect(service.selectedEmployee()?.projectAssignments).toEqual([
        {
          projectName: 'Alpha',
          status: 'Active',
          startDate: '2025-01-01',
          endDate: '2025-06-30',
          capacity: '100%',
          billabilityStatus: 'Billable',
        },
      ]);
    });

    it('sets selectedEmployeeLoading while the assignments fetch is in flight', async () => {
      setup([makeEmployee('e-1', 'Alice Smith')]);
      await service.load();
      queueAssignmentsResponse(mockApollo, []);
      const openPromise = service.openEmployeeDetail(service.employees()[0]);
      expect(service.selectedEmployeeLoading()).toBe(true);
      await openPromise;
      expect(service.selectedEmployeeLoading()).toBe(false);
    });

    it('closeEmployeeDetail clears selectedEmployee', async () => {
      setup([makeEmployee('e-1', 'Alice Smith')]);
      await service.load();
      queueAssignmentsResponse(mockApollo, []);
      await service.openEmployeeDetail(service.employees()[0]);
      service.closeEmployeeDetail();
      expect(service.selectedEmployee()).toBeNull();
    });
  });

  describe('getActiveAssignmentEmployeeCount', () => {
    it('queries assignments scoped by projectId and ACTIVE status', async () => {
      setup();
      mockApollo.query.mockReset();
      queueAssignmentsResponse(mockApollo, []);
      await service.getActiveAssignmentEmployeeCount('proj-1');

      const lastCall = mockApollo.query.mock.calls[mockApollo.query.mock.calls.length - 1][0];
      expect(lastCall.variables.input.filter).toEqual({ projectId: 'proj-1' });
      expect(lastCall.variables.input.status).toBe('ACTIVE');
    });

    it('counts distinct employees across the returned assignments', async () => {
      setup();
      mockApollo.query.mockReset();
      queueAssignmentsResponse(mockApollo, [
        makeAssignment('e-1'),
        makeAssignment('e-2'),
        makeAssignment('e-1'),
      ]);
      const count = await service.getActiveAssignmentEmployeeCount('proj-1');
      expect(count).toBe(2);
    });

    it('returns 0 when there are no assignments', async () => {
      setup();
      mockApollo.query.mockReset();
      queueAssignmentsResponse(mockApollo, []);
      const count = await service.getActiveAssignmentEmployeeCount('proj-1');
      expect(count).toBe(0);
    });
  });

  describe('navigateToPage', () => {
    it('navigates to a numeric page', () => {
      setup();
      vi.spyOn(service.pagination, 'goTo');
      service.navigateToPage(2);
      expect(service.pagination.goTo).toHaveBeenCalledWith(2);
    });

    it('does nothing for "..."', () => {
      setup();
      vi.spyOn(service.pagination, 'goTo');
      service.navigateToPage('...');
      expect(service.pagination.goTo).not.toHaveBeenCalled();
    });
  });

  describe('getPageButtonClasses', () => {
    it('returns a non-empty string', () => {
      setup();
      const classes = service.getPageButtonClasses(1);
      expect(typeof classes).toBe('string');
      expect(classes.length).toBeGreaterThan(0);
    });
  });
});
