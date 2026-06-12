import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { BonusScoresStore } from './bonus-scores.store';
import { BonusScoresService } from '@core/services/bonus-scores/bonus-scores.service';
import { BonusCalculatorService } from '@core/services/bonus-calculator/bonus-calculator.service';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { PiEarnedBonus, MonthlyEarnedBonus } from '@core/types/bonus-scores.types';
import type { EmployeeScoreGroup } from '@core/types/bonus-calculator.types';
import type { PageMeta } from '@core/types/gql-page.types';
import type { Pi } from '@core/types/pi.types';

const makeMeta = (overrides: Partial<PageMeta> = {}): PageMeta => ({
  totalElements: 0,
  totalPages: 1,
  currentPage: 0,
  ...overrides,
});

const makePi = (overrides: Partial<Pi> = {}): Pi => ({
  id: 'pi-1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'ACTIVE',
  ...overrides,
});

const makeBonus = (overrides: Partial<PiEarnedBonus> = {}): PiEarnedBonus => ({
  id: 'b-1',
  employee: {
    id: 'e-1',
    fullName: 'Alice Smith',
    seniorityLevel: { name: 'Expert', clientBillableAmt: 5000 },
  },
  score: 90,
  amount: 4500,
  createdAt: '2025-04-01T00:00:00Z',
  updatedAt: '2025-04-02T00:00:00Z',
  ...overrides,
});

describe('BonusScoresStore', () => {
  let store: InstanceType<typeof BonusScoresStore>;
  let mockBonusScoresSvc: {
    bonuses: ReturnType<typeof signal<PiEarnedBonus[]>>;
    monthlyEarnedBonuses: ReturnType<typeof signal<MonthlyEarnedBonus[]>>;
    bonusesMeta: ReturnType<typeof signal<PageMeta>>;
    loading: ReturnType<typeof signal<boolean>>;
    modalLoading: ReturnType<typeof signal<boolean>>;
    loadBonuses: ReturnType<typeof vi.fn>;
    loadMonthlyEarnedBonuses: ReturnType<typeof vi.fn>;
  };
  let mockBonusCalcSvc: {
    computing: ReturnType<typeof signal<boolean>>;
    scores: ReturnType<typeof signal<EmployeeScoreGroup[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    meta: ReturnType<typeof signal<PageMeta>>;
    compute: ReturnType<typeof vi.fn>;
    load: ReturnType<typeof vi.fn>;
  };
  let mockPiService: {
    piPeriods: ReturnType<typeof signal<Pi[]>>;
    load: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockBonusScoresSvc = {
      bonuses: signal<PiEarnedBonus[]>([]),
      monthlyEarnedBonuses: signal<MonthlyEarnedBonus[]>([]),
      bonusesMeta: signal(makeMeta()),
      loading: signal(false),
      modalLoading: signal(false),
      loadBonuses: vi.fn().mockResolvedValue(undefined),
      loadMonthlyEarnedBonuses: vi.fn().mockResolvedValue(undefined),
    };
    mockBonusCalcSvc = {
      computing: signal(false),
      scores: signal<EmployeeScoreGroup[]>([]),
      loading: signal(false),
      meta: signal(makeMeta()),
      compute: vi.fn().mockResolvedValue(undefined),
      load: vi.fn().mockResolvedValue(undefined),
    };
    mockPiService = {
      piPeriods: signal<Pi[]>([]),
      load: vi.fn().mockResolvedValue(undefined),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        BonusScoresStore,
        { provide: BonusScoresService, useValue: mockBonusScoresSvc },
        { provide: BonusCalculatorService, useValue: mockBonusCalcSvc },
        { provide: PiService, useValue: mockPiService },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    store = TestBed.inject(BonusScoresStore);
  });

  afterEach(() => vi.clearAllMocks());

  // ── Initial state ─────────────────────────────────────────────────────────────

  it('initialises piPeriodId as null', () => {
    expect(store.piPeriodId()).toBeNull();
  });

  it('initialises employeeSearch as empty string', () => {
    expect(store.employeeSearch()).toBe('');
  });

  it('initialises selectedPosition as empty string', () => {
    expect(store.selectedPosition()).toBe('');
  });

  it('initialises currentPage as 1', () => {
    expect(store.currentPage()).toBe(1);
  });

  // ── Computed ──────────────────────────────────────────────────────────────────

  it('loading reflects bonusScoresService.loading()', () => {
    mockBonusScoresSvc.loading.set(true);
    expect(store.loading()).toBe(true);
  });

  it('modalLoading reflects bonusScoresService.modalLoading()', () => {
    mockBonusScoresSvc.modalLoading.set(true);
    expect(store.modalLoading()).toBe(true);
  });

  it('computing reflects bonusCalculatorService.computing()', () => {
    mockBonusCalcSvc.computing.set(true);
    expect(store.computing()).toBe(true);
  });

  it('tableRows is empty when no bonuses', () => {
    expect(store.tableRows()).toEqual([]);
  });

  it('tableRows maps bonuses to rows', () => {
    mockBonusScoresSvc.bonuses.set([makeBonus()]);
    const rows = store.tableRows();
    expect(rows).toHaveLength(1);
    expect(rows[0].employee.fullName).toBe('Alice Smith');
    expect(rows[0].score).toBe(90);
    expect(rows[0].seniorityLevel).toBe('Expert');
  });

  it('tableRows filters by employeeSearch', () => {
    mockBonusScoresSvc.bonuses.set([
      makeBonus({
        id: 'b-1',
        employee: {
          id: 'e-1',
          fullName: 'Alice Smith',
          seniorityLevel: { name: 'Expert', clientBillableAmt: 5000 },
        },
      }),
      makeBonus({
        id: 'b-2',
        employee: {
          id: 'e-2',
          fullName: 'Bob Jones',
          seniorityLevel: { name: 'Associate', clientBillableAmt: 2000 },
        },
      }),
    ]);
    store.setEmployeeSearch('alice');
    expect(store.tableRows()).toHaveLength(1);
    expect(store.tableRows()[0].employee.fullName).toBe('Alice Smith');
  });

  it('tableRows filters by selectedPosition', () => {
    mockBonusScoresSvc.bonuses.set([
      makeBonus({
        id: 'b-1',
        employee: {
          id: 'e-1',
          fullName: 'Alice Smith',
          seniorityLevel: { name: 'Expert', clientBillableAmt: 5000 },
        },
      }),
      makeBonus({
        id: 'b-2',
        employee: {
          id: 'e-2',
          fullName: 'Bob Jones',
          seniorityLevel: { name: 'Associate', clientBillableAmt: 2000 },
        },
      }),
    ]);
    store.filterByPosition('Expert');
    expect(store.tableRows()).toHaveLength(1);
    expect(store.tableRows()[0].seniorityLevel).toBe('Expert');
  });

  it('positionOptions has "All Positions" as first entry', () => {
    expect(store.positionOptions()[0]).toEqual({ value: '', label: 'All Positions' });
  });

  it('positionOptions deduplicates seniority levels', () => {
    mockBonusScoresSvc.bonuses.set([
      makeBonus({
        id: 'b-1',
        employee: {
          id: 'e-1',
          fullName: 'Alice',
          seniorityLevel: { name: 'Expert', clientBillableAmt: 5000 },
        },
      }),
      makeBonus({
        id: 'b-2',
        employee: {
          id: 'e-2',
          fullName: 'Bob',
          seniorityLevel: { name: 'Expert', clientBillableAmt: 5000 },
        },
      }),
    ]);
    expect(store.positionOptions()).toHaveLength(2); // All Positions + Expert (deduplicated)
  });

  it('lastCalculated is null when no bonuses', () => {
    expect(store.lastCalculated()).toBeNull();
  });

  it('lastCalculated returns formatted date from most recent updatedAt', () => {
    mockBonusScoresSvc.bonuses.set([makeBonus({ updatedAt: '2025-04-15T10:00:00Z' })]);
    expect(store.lastCalculated()).toMatch(/\d{2}\/\d{2}\/\d{2}/);
  });

  it('piPeriodOptions has "All PI Periods" as first entry', () => {
    expect(store.piPeriodOptions()[0]).toEqual({ value: '', label: 'All PI Periods' });
  });

  it('piPeriodOptions includes loaded PI periods', () => {
    mockPiService.piPeriods.set([makePi()]);
    expect(store.piPeriodOptions()).toHaveLength(2);
    expect(store.piPeriodOptions()[1]).toEqual({ value: 'pi-1', label: 'PI-25.1' });
  });

  it('breadcrumbItems has correct structure', () => {
    const items = store.breadcrumbItems();
    expect(items[0]).toEqual({ label: 'Monthly Scores', routerLink: '/bonus-calculator' });
    expect(items[1]).toEqual({ label: 'Bonus Scores' });
  });

  it('totalPages reflects bonusesMeta.totalPages', () => {
    mockBonusScoresSvc.bonusesMeta.set(makeMeta({ totalPages: 4 }));
    expect(store.totalPages()).toBe(4);
  });

  it('totalElements reflects bonusesMeta.totalElements', () => {
    mockBonusScoresSvc.bonusesMeta.set(makeMeta({ totalElements: 25 }));
    expect(store.totalElements()).toBe(25);
  });

  // ── Methods ───────────────────────────────────────────────────────────────────

  it('init sets piPeriodId and resets page then loads bonuses', async () => {
    await store.init('pi-1');
    expect(store.piPeriodId()).toBe('pi-1');
    expect(store.currentPage()).toBe(1);
    expect(mockBonusScoresSvc.loadBonuses).toHaveBeenCalledWith(
      expect.objectContaining({ piPeriodId: 'pi-1', page: 1 }),
    );
  });

  it('init with null sets piPeriodId to null', async () => {
    await store.init(null);
    expect(store.piPeriodId()).toBeNull();
  });

  it('selectPiPeriod updates piPeriodId and resets position and page', async () => {
    await store.selectPiPeriod('pi-1');
    expect(store.piPeriodId()).toBe('pi-1');
    expect(store.selectedPosition()).toBe('');
    expect(store.currentPage()).toBe(1);
  });

  it('selectPiPeriod with empty string sets piPeriodId to null', async () => {
    await store.selectPiPeriod('');
    expect(store.piPeriodId()).toBeNull();
  });

  it('setEmployeeSearch updates employeeSearch', () => {
    store.setEmployeeSearch('Charlie');
    expect(store.employeeSearch()).toBe('Charlie');
  });

  it('searchEmployees updates employeeSearch', () => {
    store.searchEmployees('Dave');
    expect(store.employeeSearch()).toBe('Dave');
  });

  it('filterByPosition updates selectedPosition', () => {
    store.filterByPosition('Associate');
    expect(store.selectedPosition()).toBe('Associate');
  });

  it('openEmployeeModal calls loadMonthlyEarnedBonuses with employeeId and piPeriodId', async () => {
    await store.init('pi-1');
    await store.openEmployeeModal('e-5');
    expect(mockBonusScoresSvc.loadMonthlyEarnedBonuses).toHaveBeenCalledWith('e-5', 'pi-1');
  });

  it('goToPage sets currentPage and reloads bonuses', async () => {
    await store.goToPage(2);
    expect(store.currentPage()).toBe(2);
    expect(mockBonusScoresSvc.loadBonuses).toHaveBeenCalledWith(
      expect.objectContaining({ page: 2 }),
    );
  });

  it('nextPage increments currentPage', async () => {
    mockBonusScoresSvc.bonusesMeta.set(makeMeta({ totalPages: 5 }));
    await store.nextPage();
    expect(store.currentPage()).toBe(2);
  });

  it('nextPage does not exceed totalPages', async () => {
    mockBonusScoresSvc.bonusesMeta.set(makeMeta({ totalPages: 1 }));
    await store.nextPage();
    expect(store.currentPage()).toBe(1);
  });

  it('prevPage decrements currentPage', async () => {
    mockBonusScoresSvc.bonusesMeta.set(makeMeta({ totalPages: 5 }));
    await store.goToPage(3);
    await store.prevPage();
    expect(store.currentPage()).toBe(2);
  });

  it('prevPage does not go below 1', async () => {
    await store.prevPage();
    expect(store.currentPage()).toBe(1);
  });

  it('computeScores shows error toast when no piPeriodId is selected', async () => {
    await store.computeScores();
    expect(mockToast.error).toHaveBeenCalledWith('Please select a PI period to compute scores.');
    expect(mockBonusCalcSvc.compute).not.toHaveBeenCalled();
  });

  it('computeScores calls compute and shows success toast', async () => {
    await store.init('pi-1');
    await store.computeScores();
    expect(mockBonusCalcSvc.compute).toHaveBeenCalledWith('pi-1');
    expect(mockToast.success).toHaveBeenCalledWith('Bonus scores computed successfully.');
  });

  it('computeScores shows error toast when compute throws', async () => {
    mockBonusCalcSvc.compute.mockRejectedValue(new Error('fail'));
    await store.init('pi-1');
    await store.computeScores();
    expect(mockToast.error).toHaveBeenCalledWith('Failed to compute bonus scores.');
  });
});
