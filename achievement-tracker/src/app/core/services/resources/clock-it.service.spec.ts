import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { ToastService } from '@core/services/toast/toast.service';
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
    TestBed.configureTestingModule({
      providers: [
        ClockItService,
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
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
      TestBed.configureTestingModule({
        providers: [
          ClockItService,
          { provide: Apollo, useValue: mockApollo },
          { provide: ToastService, useValue: mockToast },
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
      TestBed.configureTestingModule({
        providers: [
          ClockItService,
          { provide: Apollo, useValue: mockApollo },
          { provide: ToastService, useValue: mockToast },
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
      mockApollo.query.mockReturnValueOnce(of({ data: { clockitEntries: { content: [] } } }));
      service.onSearch('Alice');
      expect(service.searchQuery()).toBe('Alice');
    });

    it('filters entries by employee name', async () => {
      const entries = [
        makeEntry('e-1', 'Alice Smith', 'Alpha'),
        makeEntry('e-2', 'Bob Jones', 'Beta'),
      ];
      setup(entries);
      await service.load({});
      mockApollo.query.mockReturnValueOnce(of({ data: { clockitEntries: { content: entries } } }));
      service.searchQuery.set('alice');
      await service.loadSearchResults();
      expect(service.filteredEntries().length).toBe(1);
    });

    it('filters entries by project name', async () => {
      const entries = [
        makeEntry('e-1', 'Alice Smith', 'Alpha'),
        makeEntry('e-2', 'Bob Jones', 'Beta'),
      ];
      setup(entries);
      await service.load({});
      mockApollo.query.mockReturnValueOnce(of({ data: { clockitEntries: { content: entries } } }));
      service.searchQuery.set('beta');
      await service.loadSearchResults();
      expect(service.filteredEntries().length).toBe(1);
      expect(service.filteredEntries()[0].employeeName).toBe('Bob Jones');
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

  describe('goToPage / nextPage / prevPage', () => {
    it('goToPage sets currentPage and reloads', () => {
      setup();
      service.goToPage(2);
      expect(service.currentPage()).toBe(2);
    });

    it('prevPage does not go below page 1', () => {
      setup();
      service.prevPage();
      expect(service.currentPage()).toBe(1);
    });
  });
});
