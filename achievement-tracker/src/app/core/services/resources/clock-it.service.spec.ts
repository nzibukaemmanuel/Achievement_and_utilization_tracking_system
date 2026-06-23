import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { ToastService } from '@core/services/toast/toast.service';
import { ProjectsService } from './projects.service';
import { ClockItService } from './clock-it.service';

const makeEntry = (id: string, employeeName: string, projectName: string) => ({
  id,
  employee: { fullName: employeeName },
  project: { name: projectName },
  periodMonth: 3,
  periodYear: 2025,
});

describe('ClockItService', () => {
  let service: ClockItService;
  let mockApollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };
  let mockToast: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
    info: ReturnType<typeof vi.fn>;
  };
  let mockProjectsService: { projects: ReturnType<typeof signal<{ id: string; name: string }[]>> };

  const setup = (
    clockItData: unknown = [],
    piPeriodsData: unknown = [],
    mutateResult: unknown = { data: null },
  ) => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: vi
        .fn()
        .mockReturnValueOnce(of({ data: { clockitEntries: { content: clockItData } } }))
        .mockReturnValue(of({ data: { piPeriods: { content: piPeriodsData } } })),
      mutate: vi.fn().mockReturnValue(of(mutateResult)),
    };
    mockToast = { success: vi.fn(), error: vi.fn(), info: vi.fn() };
    mockProjectsService = { projects: signal([]) };
    TestBed.configureTestingModule({
      providers: [
        ClockItService,
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
        { provide: ProjectsService, useValue: mockProjectsService },
      ],
    });
    service = TestBed.inject(ClockItService);
  };

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('initialises with empty entries', () => {
    setup();
    expect(service.entries()).toEqual([]);
  });

  it('initialises loading as false', () => {
    setup();
    expect(service.loading()).toBe(false);
  });

  describe('load', () => {
    it('populates entries from GraphQL response', async () => {
      setup([makeEntry('e-1', 'Alice Smith', 'Alpha')]);
      await service.load({});
      expect(service.entries().length).toBe(1);
      expect(service.entries()[0].employeeName).toBe('Alice Smith');
      expect(service.entries()[0].projectName).toBe('Alpha');
    });

    it('derives initials from full name', async () => {
      setup([makeEntry('e-1', 'Alice Smith', 'Alpha')]);
      await service.load({});
      expect(service.entries()[0].employeeInitials).toBe('AS');
    });

    it('derives initials for single-word names', async () => {
      setup([makeEntry('e-1', 'Madonna', 'Alpha')]);
      await service.load({});
      expect(service.entries()[0].employeeInitials).toBe('MA');
    });

    it('formats the period correctly', async () => {
      setup([makeEntry('e-1', 'Alice', 'Alpha')]);
      await service.load({});
      expect(service.entries()[0].period).toBe('March-2025');
    });

    it('sets loading to false after load', async () => {
      setup([]);
      await service.load({});
      expect(service.loading()).toBe(false);
    });

    it('does nothing when data is null', async () => {
      TestBed.resetTestingModule();
      mockApollo = {
        query: vi.fn().mockReturnValue(of({ data: null })),
        mutate: vi.fn(),
      };
      mockToast = { success: vi.fn(), error: vi.fn(), info: vi.fn() };
      mockProjectsService = { projects: signal([]) };
      TestBed.configureTestingModule({
        providers: [
          ClockItService,
          { provide: Apollo, useValue: mockApollo },
          { provide: ToastService, useValue: mockToast },
          { provide: ProjectsService, useValue: mockProjectsService },
        ],
      });
      service = TestBed.inject(ClockItService);
      await service.load({});
      expect(service.entries()).toEqual([]);
    });
  });

  describe('syncClockEntries', () => {
    it('shows error when no active PI period found', async () => {
      setup([], []);
      await service.syncClockEntries();
      expect(mockToast.error).toHaveBeenCalledWith(
        'No active PI period found. Cannot sync Clock-IT data.',
      );
    });

    it('syncs and shows success when active period exists', async () => {
      TestBed.resetTestingModule();
      mockApollo = {
        query: vi
          .fn()
          .mockReturnValueOnce(
            of({ data: { piPeriods: { content: [{ id: 'pi-1', status: 'ONGOING' }] } } }),
          )
          .mockReturnValue(of({ data: { clockitEntries: { content: [] } } })),
        mutate: vi.fn().mockReturnValue(of({ data: {} })),
      };
      mockToast = { success: vi.fn(), error: vi.fn(), info: vi.fn() };
      mockProjectsService = { projects: signal([]) };
      TestBed.configureTestingModule({
        providers: [
          ClockItService,
          { provide: Apollo, useValue: mockApollo },
          { provide: ToastService, useValue: mockToast },
          { provide: ProjectsService, useValue: mockProjectsService },
        ],
      });
      service = TestBed.inject(ClockItService);
      await service.syncClockEntries();
      expect(mockToast.success).toHaveBeenCalledWith('Clock-IT data synced successfully.');
    });
  });

  describe('onSearch', () => {
    it('sets searchQuery signal', () => {
      setup();
      service.onSearch('Alice');
      expect(service.searchQuery()).toBe('Alice');
    });

    it('filters entries by employee name', async () => {
      setup([makeEntry('e-1', 'Alice Smith', 'Alpha'), makeEntry('e-2', 'Bob Jones', 'Beta')]);
      await service.load({});
      service.onSearch('alice');
      expect(service.filteredEntries().length).toBe(1);
    });
  });

  describe('onProjectFilter', () => {
    it('sets projectFilter and reloads', () => {
      setup([], []);
      service.onProjectFilter('p-1');
      expect(service.projectFilter()).toBe('p-1');
    });
  });

  describe('onPeriodFilter', () => {
    it('clears month and year when period is empty', () => {
      setup([], []);
      service.onPeriodFilter('');
      expect(service.periodFilter()).toBe('');
    });

    it('parses month and year from period string', () => {
      setup([], []);
      service.onPeriodFilter('March-2025');
      expect(service.periodFilter()).toBe('March-2025');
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
      expect(service.getPageButtonClasses(1).length).toBeGreaterThan(0);
    });
  });

  describe('projectOptions computed', () => {
    it('starts with an "All projects" option', () => {
      setup();
      expect(service.projectOptions()[0]).toEqual({ value: '', label: 'All projects' });
    });

    it('includes project options from ProjectsService', () => {
      setup();
      mockProjectsService.projects.set([{ id: 'p-1', name: 'Alpha' } as never]);
      expect(service.projectOptions().length).toBe(2);
      expect(service.projectOptions()[1].label).toBe('Alpha');
    });
  });
});
