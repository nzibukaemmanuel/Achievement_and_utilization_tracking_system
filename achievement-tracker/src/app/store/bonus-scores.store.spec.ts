import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { BonusScoresStore } from './bonus-scores.store';
import { BonusScoresService } from '@core/services/bonus-scores/bonus-scores.service';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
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
  maxPercentOfSalary: 12.5,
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
  };
  let mockBonusPeriodService: {
    bonusPeriods: ReturnType<typeof signal<BonusPeriodListItem[]>>;
    load: ReturnType<typeof vi.fn>;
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
    };

    mockBonusPeriodService = {
      bonusPeriods: bonusPeriodsSignal,
      load: vi.fn().mockResolvedValue(undefined),
    };

    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        BonusScoresStore,
        { provide: BonusScoresService, useValue: mockBonusScoresService },
        { provide: BonusPeriodService, useValue: mockBonusPeriodService },
        { provide: ToastService, useValue: mockToast },
      ],
    });

    store = TestBed.inject(BonusScoresStore);
  });

  afterEach(() => vi.clearAllMocks());

  // ── onInit hook ──────────────────────────────────────────────────────────

  it('calls bonusPeriodService.load on initialisation', () => {
    expect(mockBonusPeriodService.load).toHaveBeenCalledTimes(1);
  });

  // ── Initial state ────────────────────────────────────────────────────────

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

  // ── computed: loading ────────────────────────────────────────────────────

  it('loading reflects service.bonusesLoading', () => {
    mockBonusScoresService.bonusesLoading.set(true);
    expect(store.loading()).toBe(true);
    mockBonusScoresService.bonusesLoading.set(false);
    expect(store.loading()).toBe(false);
  });

  // ── computed: filteredBonuses ────────────────────────────────────────────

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

  // ── computed: projectOptions ─────────────────────────────────────────────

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

  // ── computed: bonusPeriodOptions ─────────────────────────────────────────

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

  // ── computed: bonusPeriodLabel ────────────────────────────────────────────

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

  // ── setSearch ────────────────────────────────────────────────────────────

  describe('setSearch', () => {
    it('updates the search signal', () => {
      store.setSearch('alice');
      expect(store.search()).toBe('alice');
    });
  });

  // ── setProjectFilter ─────────────────────────────────────────────────────

  describe('setProjectFilter', () => {
    it('updates the projectFilter signal', () => {
      store.setProjectFilter('Project Alpha');
      expect(store.projectFilter()).toBe('Project Alpha');
    });
  });

  // ── closeModal ───────────────────────────────────────────────────────────

  describe('closeModal', () => {
    it('sets selectedEmployee to null', async () => {
      await store.selectEmployee(makeBonus());
      store.closeModal();
      expect(store.selectedEmployee()).toBeNull();
    });
  });

  // ── initialize ───────────────────────────────────────────────────────────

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

  // ── selectBonusPeriod ────────────────────────────────────────────────────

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

  // ── goToPage / nextPage / prevPage ───────────────────────────────────────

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

  // ── computeScores ────────────────────────────────────────────────────────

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

  // ── selectEmployee ───────────────────────────────────────────────────────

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

  // ── computed: pagination ─────────────────────────────────────────────────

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
