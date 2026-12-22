import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { BonusScoresStore } from './bonus-scores.store';
import { BonusScoresService } from '@core/services/bonus-scores/bonus-scores.service';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { BonusScoresExportService } from '@core/services/bonus-scores/bonus-scores-export.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { EarnedBonusItem } from '@core/types/bonus-scores.types';
import type { BonusPeriodListItem } from '@core/types/bonus-period.types';
import type { PageMeta } from '@core/types/gql-page.types';

const makeBonus = (overrides: Partial<EarnedBonusItem> = {}): EarnedBonusItem => ({
  id: 'b-1',
  employee: { id: 'emp-1', fullName: 'John Doe', country: 'GHANA' },
  score: 85,
  amount: 1000,
  maxBonus: 2000,
  ...overrides,
});

const makeBonusPeriod = (overrides: Partial<BonusPeriodListItem> = {}): BonusPeriodListItem => ({
  id: 'bp-1',
  code: 'BP-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'ACTIVE',
  createdAt: null,
  updatedAt: null,
  ...overrides,
});

describe('BonusScoresStore', () => {
  let store: InstanceType<typeof BonusScoresStore>;
  let bonusesSignal: ReturnType<typeof signal<EarnedBonusItem[]>>;
  let bonusPeriodsSignal: ReturnType<typeof signal<BonusPeriodListItem[]>>;
  let bonusesMetaSignal: ReturnType<typeof signal<PageMeta>>;
  let seniorityMapSignal: ReturnType<typeof signal<Map<string, string>>>;
  let projectMapSignal: ReturnType<typeof signal<Map<string, string>>>;
  let mockBonusScoresService: {
    bonuses: ReturnType<typeof signal<EarnedBonusItem[]>>;
    bonusesLoading: ReturnType<typeof signal<boolean>>;
    computing: ReturnType<typeof signal<boolean>>;
    monthlyLoading: ReturnType<typeof signal<boolean>>;
    monthlyEarnedBonuses: ReturnType<typeof signal<unknown[]>>;
    seniorityMap: ReturnType<typeof signal<Map<string, string>>>;
    projectMap: ReturnType<typeof signal<Map<string, string>>>;
    lastComputedAt: ReturnType<typeof signal<string | null>>;
    bonusesMeta: ReturnType<typeof signal<PageMeta>>;
    loadEarnedBonuses: ReturnType<typeof vi.fn>;
    computeScores: ReturnType<typeof vi.fn>;
    loadEnrichmentData: ReturnType<typeof vi.fn>;
    loadMonthlyEarnedBonuses: ReturnType<typeof vi.fn>;
    fetchAllEarnedBonuses: ReturnType<typeof vi.fn>;
    fetchComputeSkips: ReturnType<typeof vi.fn>;
  };
  let mockExportService: { export: ReturnType<typeof vi.fn> };
  let mockBonusPeriodService: {
    bonusPeriods: ReturnType<typeof signal<BonusPeriodListItem[]>>;
    load: ReturnType<typeof vi.fn>;
    loadIfNeeded: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    bonusesSignal = signal<EarnedBonusItem[]>([]);
    bonusPeriodsSignal = signal<BonusPeriodListItem[]>([]);
    bonusesMetaSignal = signal<PageMeta>({ totalElements: 0, totalPages: 1, currentPage: 0 });
    seniorityMapSignal = signal<Map<string, string>>(new Map());
    projectMapSignal = signal<Map<string, string>>(new Map());

    mockBonusScoresService = {
      bonuses: bonusesSignal,
      bonusesLoading: signal(false),
      computing: signal(false),
      monthlyLoading: signal(false),
      monthlyEarnedBonuses: signal([]),
      seniorityMap: seniorityMapSignal,
      projectMap: projectMapSignal,
      lastComputedAt: signal(null),
      bonusesMeta: bonusesMetaSignal,
      loadEarnedBonuses: vi.fn().mockResolvedValue(undefined),
      computeScores: vi.fn().mockResolvedValue(undefined),
      loadEnrichmentData: vi.fn().mockResolvedValue(undefined),
      loadMonthlyEarnedBonuses: vi.fn().mockResolvedValue(undefined),
      fetchAllEarnedBonuses: vi.fn().mockResolvedValue([]),
      fetchComputeSkips: vi.fn().mockResolvedValue([]),
    };

    mockExportService = { export: vi.fn().mockResolvedValue(undefined) };

    mockBonusPeriodService = {
      bonusPeriods: bonusPeriodsSignal,
      load: vi.fn().mockResolvedValue(undefined),
      loadIfNeeded: vi.fn(),
    };

    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        BonusScoresStore,
        { provide: BonusScoresService, useValue: mockBonusScoresService },
        { provide: BonusPeriodService, useValue: mockBonusPeriodService },
        { provide: ToastService, useValue: mockToast },
        { provide: BonusScoresExportService, useValue: mockExportService },
      ],
    });

    store = TestBed.inject(BonusScoresStore);
  });

  afterEach(() => vi.clearAllMocks());

  it('calls bonusPeriodService.loadIfNeeded on initialisation', () => {
    expect(mockBonusPeriodService.loadIfNeeded).toHaveBeenCalledTimes(1);
  });

  it('initialises bonusPeriodId as null', () => {
    expect(store.bonusPeriodId()).toBeNull();
  });

  it('initialises currentPage as 1', () => {
    expect(store.currentPage()).toBe(1);
  });

  it('initialises search as empty string', () => {
    expect(store.search()).toBe('');
  });

  it('initialises projectFilter as empty string', () => {
    expect(store.projectFilter()).toBe('');
  });

  it('initialises selectedEmployee as null', () => {
    expect(store.selectedEmployee()).toBeNull();
  });

  it('loading reflects service.bonusesLoading', () => {
    mockBonusScoresService.bonusesLoading.set(true);
    expect(store.loading()).toBe(true);
    mockBonusScoresService.bonusesLoading.set(false);
    expect(store.loading()).toBe(false);
  });

  describe('filteredBonuses', () => {
    beforeEach(() => {
      bonusesSignal.set([
        makeBonus({
          id: 'b-1',
          employee: { id: 'emp-1', fullName: 'Alice Smith', country: 'GHANA' },
        }),
        makeBonus({
          id: 'b-2',
          employee: { id: 'emp-2', fullName: 'Bob Jones', country: 'RWANDA' },
        }),
      ]);
    });

    it('returns all bonuses with no filters', () => {
      expect(store.filteredBonuses()).toHaveLength(2);
    });

    it('filters by name when search is set', () => {
      store.setSearch('alice');
      expect(store.search()).toBe('alice');
      expect(store.filteredBonuses()).toHaveLength(1);
      expect(store.filteredBonuses()[0]?.employee.fullName).toBe('Alice Smith');
    });

    it('filters by project name when search matches a project', () => {
      projectMapSignal.set(
        new Map([
          ['emp-1', 'Project Alpha'],
          ['emp-2', 'Project Beta'],
        ]),
      );
      store.setSearch('alpha');
      expect(store.filteredBonuses()).toHaveLength(1);
      expect(store.filteredBonuses()[0]?.employee.id).toBe('emp-1');
    });

    it('returns all bonuses when search is cleared', () => {
      store.setSearch('alice');
      store.setSearch('');
      expect(store.filteredBonuses()).toHaveLength(2);
    });

    it('filters by project', () => {
      projectMapSignal.set(
        new Map([
          ['emp-1', 'Project Alpha'],
          ['emp-2', 'Project Beta'],
        ]),
      );
      store.setProjectFilter('Project Beta');
      expect(store.filteredBonuses()).toHaveLength(1);
      expect(store.filteredBonuses()[0]?.employee.id).toBe('emp-2');
    });

    it('searchBonuses calls loadEarnedBonuses with trimmed search term and resets to page 1', async () => {
      await store.searchBonuses('alice');
      expect(store.search()).toBe('alice');
      expect(store.currentPage()).toBe(1);
      expect(mockBonusScoresService.loadEarnedBonuses).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'alice' }),
      );
    });
  });

  describe('projectOptions', () => {
    it('always includes "All Projects" as the first option', () => {
      expect(store.projectOptions()[0]).toEqual({ value: '', label: 'All Projects' });
    });

    it('includes unique project names in sorted order', () => {
      projectMapSignal.set(
        new Map([
          ['e1', 'Zebra Project'],
          ['e2', 'Alpha Project'],
        ]),
      );
      const options = store.projectOptions();
      expect(options[1]?.label).toBe('Alpha Project');
      expect(options[2]?.label).toBe('Zebra Project');
    });
  });

  describe('bonusPeriodOptions', () => {
    it('always includes "All Bonus Periods" as the first option', () => {
      expect(store.bonusPeriodOptions()[0]).toEqual({ value: '', label: 'All Bonus Periods' });
    });

    it('maps bonusPeriods to value/label options', () => {
      bonusPeriodsSignal.set([makeBonusPeriod({ id: 'bp-1', code: 'BP-25.1' })]);
      expect(store.bonusPeriodOptions()).toHaveLength(2);
      expect(store.bonusPeriodOptions()[1]).toEqual({ value: 'bp-1', label: 'BP-25.1' });
    });
  });

  describe('bonusPeriodLabel', () => {
    it('returns null when no bonusPeriodId is selected', () => {
      expect(store.bonusPeriodLabel()).toBeNull();
    });

    it('returns a formatted label when a Bonus Period is selected', async () => {
      bonusPeriodsSignal.set([
        makeBonusPeriod({
          id: 'bp-1',
          code: 'BP-25.1',
          startDate: '2025-01-01',
          endDate: '2025-03-31',
        }),
      ]);
      await store.initialize('bp-1');
      expect(store.bonusPeriodLabel()).toMatch(/BP-25\.1/);
    });
  });

  describe('setSearch', () => {
    it('updates the search signal', () => {
      store.setSearch('alice');
      expect(store.search()).toBe('alice');
    });
  });

  describe('setProjectFilter', () => {
    it('updates the projectFilter signal', () => {
      store.setProjectFilter('Project Alpha');
      expect(store.projectFilter()).toBe('Project Alpha');
    });
  });

  describe('closeModal', () => {
    it('sets selectedEmployee to null', async () => {
      await store.selectEmployee(makeBonus());
      store.closeModal();
      expect(store.selectedEmployee()).toBeNull();
    });
  });

  describe('initialize', () => {
    it('sets bonusPeriodId', async () => {
      await store.initialize('bp-1');
      expect(store.bonusPeriodId()).toBe('bp-1');
    });

    it('calls loadEarnedBonuses and loadEnrichmentData', async () => {
      await store.initialize('bp-1');
      expect(mockBonusScoresService.loadEarnedBonuses).toHaveBeenCalled();
      expect(mockBonusScoresService.loadEnrichmentData).toHaveBeenCalled();
    });
  });

  describe('selectBonusPeriod', () => {
    it('sets bonusPeriodId and resets page to 1', async () => {
      await store.goToPage(3);
      await store.selectBonusPeriod('bp-2');
      expect(store.bonusPeriodId()).toBe('bp-2');
      expect(store.currentPage()).toBe(1);
    });

    it('converts empty string to null', async () => {
      await store.selectBonusPeriod('');
      expect(store.bonusPeriodId()).toBeNull();
    });

    it('clears selectedEmployee', async () => {
      await store.selectEmployee(makeBonus());
      await store.selectBonusPeriod('bp-1');
      expect(store.selectedEmployee()).toBeNull();
    });
  });

  describe('goToPage', () => {
    it('sets currentPage and reloads bonuses', async () => {
      await store.goToPage(3);
      expect(store.currentPage()).toBe(3);
      expect(mockBonusScoresService.loadEarnedBonuses).toHaveBeenCalled();
    });
  });

  describe('nextPage', () => {
    it('increments currentPage when below totalPages', async () => {
      bonusesMetaSignal.set({ totalElements: 20, totalPages: 3, currentPage: 0 });
      await store.goToPage(1);
      await store.nextPage();
      expect(store.currentPage()).toBe(2);
    });

    it('does not exceed totalPages', async () => {
      bonusesMetaSignal.set({ totalElements: 5, totalPages: 1, currentPage: 0 });
      await store.nextPage();
      expect(store.currentPage()).toBe(1);
    });
  });

  describe('prevPage', () => {
    it('decrements currentPage when above 1', async () => {
      await store.goToPage(2);
      await store.prevPage();
      expect(store.currentPage()).toBe(1);
    });

    it('does not go below 1', async () => {
      await store.prevPage();
      expect(store.currentPage()).toBe(1);
    });
  });

  describe('computeScores', () => {
    it('does nothing when bonusPeriodId is null', async () => {
      await store.computeScores();
      expect(mockBonusScoresService.computeScores).not.toHaveBeenCalled();
    });

    it('calls service.computeScores with the bonusPeriodId', async () => {
      await store.initialize('bp-1');
      await store.computeScores();
      expect(mockBonusScoresService.computeScores).toHaveBeenCalledWith('bp-1');
    });

    it('shows success toast after computing', async () => {
      await store.initialize('bp-1');
      await store.computeScores();
      expect(mockToast.success).toHaveBeenCalledWith('Bonus scores calculated successfully.');
    });

    it('shows error toast when computeScores throws', async () => {
      await store.initialize('bp-1');
      mockBonusScoresService.computeScores.mockRejectedValue(new Error('Network error'));
      await store.computeScores();
      expect(mockToast.error).toHaveBeenCalledWith('Failed to calculate bonus scores.');
    });
  });

  describe('selectEmployee', () => {
    it('sets selectedEmployee with seniority from seniorityMap', async () => {
      seniorityMapSignal.set(new Map([['emp-1', 'Senior']]));
      await store.selectEmployee(makeBonus());
      expect(store.selectedEmployee()?.fullName).toBe('John Doe');
      expect(store.selectedEmployee()?.seniorityLevel).toBe('Senior');
    });

    it('uses "—" when employee is not in the seniorityMap', async () => {
      await store.selectEmployee(makeBonus());
      expect(store.selectedEmployee()?.seniorityLevel).toBe('—');
    });

    it('calls service.loadMonthlyEarnedBonuses', async () => {
      await store.selectEmployee(makeBonus());
      expect(mockBonusScoresService.loadMonthlyEarnedBonuses).toHaveBeenCalled();
    });
  });

  describe('exportScores()', () => {
    const ghana = makeBonus({
      id: 'b-1',
      employee: { id: 'e1', fullName: 'Ama', country: 'GHANA' },
    });
    const rwanda = makeBonus({
      id: 'b-2',
      employee: { id: 'e2', fullName: 'Jean', country: 'RWANDA' },
    });

    beforeEach(() => {
      bonusPeriodsSignal.set([makeBonusPeriod()]);
      projectMapSignal.set(
        new Map([
          ['e1', 'Alpha'],
          ['e2', 'Beta'],
        ]),
      );
      seniorityMapSignal.set(
        new Map([
          ['e1', 'SA'],
          ['e2', 'EX'],
        ]),
      );
      mockBonusScoresService.fetchAllEarnedBonuses.mockResolvedValue([ghana, rwanda]);
      mockBonusScoresService.fetchComputeSkips.mockResolvedValue([]);
    });

    it('exports every bonus of the selected period, not only the page on screen', async () => {
      await store.initialize('bp-1');
      await store.exportScores('excel');
      expect(mockBonusScoresService.fetchAllEarnedBonuses).toHaveBeenCalledWith('bp-1');
      expect(mockBonusScoresService.fetchComputeSkips).toHaveBeenCalledWith('bp-1');
      const [payload, format] = mockExportService.export.mock.calls[0];
      expect(format).toBe('excel');
      expect(payload.rows.map((r: { employeeName: string }) => r.employeeName)).toEqual([
        'Ama',
        'Jean',
      ]);
      expect(payload.periodCode).toBe('BP-25.1');
      expect(payload.periodLabel).toBe('BP-25.1 (Jan–Mar)');
    });

    it('keeps only the bonuses the applied filters select', async () => {
      await store.initialize('bp-1');
      store.setCountryFilter('Rwanda');
      await store.exportScores('pdf');
      const [payload, format] = mockExportService.export.mock.calls[0];
      expect(format).toBe('pdf');
      expect(payload.rows).toHaveLength(1);
      expect(payload.rows[0].employeeName).toBe('Jean');
      expect(payload.appliedFilters).toEqual(['Country: Rwanda']);
    });

    it('includes the calculation warnings in the file', async () => {
      mockBonusScoresService.fetchComputeSkips.mockResolvedValue([
        {
          id: 's-1',
          employee: { id: 'e1', fullName: 'Ama' },
          project: { id: 'p1', name: 'Alpha' },
          periodMonth: 2,
          periodYear: 2025,
          reason: 'NO_CLOCKIT_HOURS',
          detail: null,
        },
      ]);
      await store.initialize('bp-1');
      await store.exportScores('excel');
      expect(mockExportService.export.mock.calls[0][0].warnings).toHaveLength(1);
    });

    it('is exporting while the file is prepared and not afterwards', async () => {
      await store.initialize('bp-1');
      let during = false;
      mockExportService.export.mockImplementationOnce(async () => {
        during = store.exporting();
      });
      await store.exportScores('excel');
      expect(during).toBe(true);
      expect(store.exporting()).toBe(false);
    });

    it('ignores a second export while one is running', async () => {
      await store.initialize('bp-1');
      const first = store.exportScores('excel');
      await store.exportScores('pdf');
      await first;
      expect(mockExportService.export).toHaveBeenCalledTimes(1);
    });

    it('shows a success toast', async () => {
      await store.initialize('bp-1');
      await store.exportScores('excel');
      expect(mockToast.success).toHaveBeenCalledWith('Bonus scores exported as Excel.');
    });

    it('shows an error toast and exports nothing when the filters leave no bonuses', async () => {
      await store.initialize('bp-1');
      store.setSearch('nobody');
      await store.exportScores('excel');
      expect(mockExportService.export).not.toHaveBeenCalled();
      expect(mockToast.error).toHaveBeenCalledWith('There are no bonus scores to export.');
      expect(store.exporting()).toBe(false);
    });

    it('shows an error toast when loading the data fails', async () => {
      mockBonusScoresService.fetchAllEarnedBonuses.mockRejectedValue(new Error('network'));
      await store.initialize('bp-1');
      await store.exportScores('excel');
      expect(mockExportService.export).not.toHaveBeenCalled();
      expect(mockToast.error).toHaveBeenCalledWith(
        'Failed to export bonus scores. Please try again.',
      );
      expect(store.exporting()).toBe(false);
    });

    it('shows an error toast when building the file fails', async () => {
      mockExportService.export.mockRejectedValue(new Error('boom'));
      await store.initialize('bp-1');
      await store.exportScores('pdf');
      expect(mockToast.error).toHaveBeenCalledWith(
        'Failed to export bonus scores. Please try again.',
      );
      expect(mockToast.success).not.toHaveBeenCalled();
      expect(store.exporting()).toBe(false);
    });
  });

  describe('totalPages / totalElements / pageRangeEnd', () => {
    it('totalPages reflects service.bonusesMeta', () => {
      bonusesMetaSignal.set({ totalElements: 25, totalPages: 3, currentPage: 0 });
      expect(store.totalPages()).toBe(3);
    });

    it('totalElements reflects service.bonusesMeta', () => {
      bonusesMetaSignal.set({ totalElements: 25, totalPages: 3, currentPage: 0 });
      expect(store.totalElements()).toBe(25);
    });

    it('pageRangeEnd is capped at totalElements on the last page', async () => {
      bonusesMetaSignal.set({ totalElements: 25, totalPages: 3, currentPage: 0 });
      await store.goToPage(3);
      expect(store.pageRangeEnd()).toBe(25);
    });
  });
});
