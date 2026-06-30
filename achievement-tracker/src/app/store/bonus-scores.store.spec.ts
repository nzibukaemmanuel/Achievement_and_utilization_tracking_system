import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { BonusScoresStore } from './bonus-scores.store';
import { BonusScoresService } from '@core/services/bonus-scores/bonus-scores.service';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { PiEarnedBonusItem } from '@core/types/bonus-scores.types';
import type { Pi } from '@core/types/pi.types';
import type { PageMeta } from '@core/types/gql-page.types';

const makeBonus = (overrides: Partial<PiEarnedBonusItem> = {}): PiEarnedBonusItem => ({
  id: 'b-1',
  employee: { id: 'emp-1', fullName: 'John Doe' },
  score: 85,
  amount: 1000,
  ...overrides,
});

const makePi = (overrides: Partial<Pi> = {}): Pi => ({
  id: 'pi-1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'ONGOING',
  ...overrides,
});

describe('BonusScoresStore', () => {
  let store: InstanceType<typeof BonusScoresStore>;
  let piBonusesSignal: ReturnType<typeof signal<PiEarnedBonusItem[]>>;
  let piPeriodsSignal: ReturnType<typeof signal<Pi[]>>;
  let piMetaSignal: ReturnType<typeof signal<PageMeta>>;
  let seniorityMapSignal: ReturnType<typeof signal<Map<string, string>>>;
  let projectMapSignal: ReturnType<typeof signal<Map<string, string>>>;
  let mockBonusScoresService: {
    piBonuses: ReturnType<typeof signal<PiEarnedBonusItem[]>>;
    piLoading: ReturnType<typeof signal<boolean>>;
    computing: ReturnType<typeof signal<boolean>>;
    monthlyLoading: ReturnType<typeof signal<boolean>>;
    monthlyGroups: ReturnType<typeof signal<unknown[]>>;
    seniorityMap: ReturnType<typeof signal<Map<string, string>>>;
    projectMap: ReturnType<typeof signal<Map<string, string>>>;
    lastComputedAt: ReturnType<typeof signal<string | null>>;
    piMeta: ReturnType<typeof signal<PageMeta>>;
    loadPiBonuses: ReturnType<typeof vi.fn>;
    computeScores: ReturnType<typeof vi.fn>;
    loadEnrichmentData: ReturnType<typeof vi.fn>;
    loadMonthlyGroups: ReturnType<typeof vi.fn>;
  };
  let mockPiService: {
    piPeriods: ReturnType<typeof signal<Pi[]>>;
    load: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    piBonusesSignal = signal<PiEarnedBonusItem[]>([]);
    piPeriodsSignal = signal<Pi[]>([]);
    piMetaSignal = signal<PageMeta>({ totalElements: 0, totalPages: 1, currentPage: 0 });
    seniorityMapSignal = signal<Map<string, string>>(new Map());
    projectMapSignal = signal<Map<string, string>>(new Map());

    mockBonusScoresService = {
      piBonuses: piBonusesSignal,
      piLoading: signal(false),
      computing: signal(false),
      monthlyLoading: signal(false),
      monthlyGroups: signal([]),
      seniorityMap: seniorityMapSignal,
      projectMap: projectMapSignal,
      lastComputedAt: signal(null),
      piMeta: piMetaSignal,
      loadPiBonuses: vi.fn().mockResolvedValue(undefined),
      computeScores: vi.fn().mockResolvedValue(undefined),
      loadEnrichmentData: vi.fn().mockResolvedValue(undefined),
      loadMonthlyGroups: vi.fn().mockResolvedValue(undefined),
    };

    mockPiService = {
      piPeriods: piPeriodsSignal,
      load: vi.fn().mockResolvedValue(undefined),
    };

    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        BonusScoresStore,
        { provide: BonusScoresService, useValue: mockBonusScoresService },
        { provide: PiService, useValue: mockPiService },
        { provide: ToastService, useValue: mockToast },
      ],
    });

    store = TestBed.inject(BonusScoresStore);
  });

  afterEach(() => vi.clearAllMocks());

  // ── onInit hook ──────────────────────────────────────────────────────────

  it('calls piService.load on initialisation', () => {
    expect(mockPiService.load).toHaveBeenCalledTimes(1);
  });

  // ── Initial state ────────────────────────────────────────────────────────

  it('initialises piPeriodId as null', () => {
    expect(store.piPeriodId()).toBeNull();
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

  it('loading reflects service.piLoading', () => {
    mockBonusScoresService.piLoading.set(true);
    expect(store.loading()).toBe(true);
    mockBonusScoresService.piLoading.set(false);
    expect(store.loading()).toBe(false);
  });

  // ── computed: filteredBonuses ────────────────────────────────────────────

  describe('filteredBonuses', () => {
    beforeEach(() => {
      piBonusesSignal.set([
        makeBonus({ id: 'b-1', employee: { id: 'emp-1', fullName: 'Alice Smith' } }),
        makeBonus({ id: 'b-2', employee: { id: 'emp-2', fullName: 'Bob Jones' } }),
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

    it('searchBonuses calls loadPiBonuses with trimmed search term and resets to page 1', async () => {
      await store.searchBonuses('alice');
      expect(store.search()).toBe('alice');
      expect(store.currentPage()).toBe(1);
      expect(mockBonusScoresService.loadPiBonuses).toHaveBeenCalledWith(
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

  // ── computed: piPeriodOptions ────────────────────────────────────────────

  describe('piPeriodOptions', () => {
    it('always includes "All PI Periods" as the first option', () => {
      expect(store.piPeriodOptions()[0]).toEqual({ value: '', label: 'All PI Periods' });
    });

    it('maps piPeriods to value/label options', () => {
      piPeriodsSignal.set([makePi({ id: 'pi-1', code: 'PI-25.1' })]);
      expect(store.piPeriodOptions()).toHaveLength(2);
      expect(store.piPeriodOptions()[1]).toEqual({ value: 'pi-1', label: 'PI-25.1' });
    });
  });

  // ── computed: piPeriodLabel ──────────────────────────────────────────────

  describe('piPeriodLabel', () => {
    it('returns null when no piPeriodId is selected', () => {
      expect(store.piPeriodLabel()).toBeNull();
    });

    it('returns a formatted label when a PI period is selected', async () => {
      piPeriodsSignal.set([
        makePi({ id: 'pi-1', code: 'PI-25.1', startDate: '2025-01-01', endDate: '2025-03-31' }),
      ]);
      await store.initialize('pi-1');
      expect(store.piPeriodLabel()).toMatch(/PI-25\.1/);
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
    it('sets piPeriodId', async () => {
      await store.initialize('pi-1');
      expect(store.piPeriodId()).toBe('pi-1');
    });

    it('calls loadPiBonuses and loadEnrichmentData', async () => {
      await store.initialize('pi-1');
      expect(mockBonusScoresService.loadPiBonuses).toHaveBeenCalled();
      expect(mockBonusScoresService.loadEnrichmentData).toHaveBeenCalled();
    });
  });

  // ── selectPiPeriod ───────────────────────────────────────────────────────

  describe('selectPiPeriod', () => {
    it('sets piPeriodId and resets page to 1', async () => {
      await store.goToPage(3);
      await store.selectPiPeriod('pi-2');
      expect(store.piPeriodId()).toBe('pi-2');
      expect(store.currentPage()).toBe(1);
    });

    it('converts empty string to null', async () => {
      await store.selectPiPeriod('');
      expect(store.piPeriodId()).toBeNull();
    });

    it('clears selectedEmployee', async () => {
      await store.selectEmployee(makeBonus());
      await store.selectPiPeriod('pi-1');
      expect(store.selectedEmployee()).toBeNull();
    });
  });

  // ── goToPage / nextPage / prevPage ───────────────────────────────────────

  describe('goToPage', () => {
    it('sets currentPage and reloads bonuses', async () => {
      await store.goToPage(3);
      expect(store.currentPage()).toBe(3);
      expect(mockBonusScoresService.loadPiBonuses).toHaveBeenCalled();
    });
  });

  describe('nextPage', () => {
    it('increments currentPage when below totalPages', async () => {
      piMetaSignal.set({ totalElements: 20, totalPages: 3, currentPage: 0 });
      await store.goToPage(1);
      await store.nextPage();
      expect(store.currentPage()).toBe(2);
    });

    it('does not exceed totalPages', async () => {
      piMetaSignal.set({ totalElements: 5, totalPages: 1, currentPage: 0 });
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
    it('does nothing when piPeriodId is null', async () => {
      await store.computeScores();
      expect(mockBonusScoresService.computeScores).not.toHaveBeenCalled();
    });

    it('calls service.computeScores with the piPeriodId', async () => {
      await store.initialize('pi-1');
      await store.computeScores();
      expect(mockBonusScoresService.computeScores).toHaveBeenCalledWith('pi-1');
    });

    it('shows success toast after computing', async () => {
      await store.initialize('pi-1');
      await store.computeScores();
      expect(mockToast.success).toHaveBeenCalledWith('Bonus scores calculated successfully.');
    });

    it('shows error toast when computeScores throws', async () => {
      await store.initialize('pi-1');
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

    it('calls service.loadMonthlyGroups', async () => {
      await store.selectEmployee(makeBonus());
      expect(mockBonusScoresService.loadMonthlyGroups).toHaveBeenCalled();
    });
  });

  // ── computed: pagination ─────────────────────────────────────────────────

  describe('totalPages / totalElements / pageRangeEnd', () => {
    it('totalPages reflects service.piMeta', () => {
      piMetaSignal.set({ totalElements: 25, totalPages: 3, currentPage: 0 });
      expect(store.totalPages()).toBe(3);
    });

    it('totalElements reflects service.piMeta', () => {
      piMetaSignal.set({ totalElements: 25, totalPages: 3, currentPage: 0 });
      expect(store.totalElements()).toBe(25);
    });

    it('pageRangeEnd is capped at totalElements on the last page', async () => {
      piMetaSignal.set({ totalElements: 25, totalPages: 3, currentPage: 0 });
      await store.goToPage(3);
      expect(store.pageRangeEnd()).toBe(25);
    });
  });
});
