import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BonusCalculatorStore } from './bonus-calculator.store';
import { BonusCalculatorService } from '@core/services/bonus-calculator/bonus-calculator.service';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { BonusScoresService } from '@core/services/bonus-scores/bonus-scores.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UserService } from '@core/services/user/user.service';
import { StaffingView } from '@core/enums/staffing-view.enum';

const makeEarnedBonus = (overrides: Partial<{ id: string; fullName: string }> = {}) => ({
  id: overrides.id ?? 'eb-1',
  employee: { id: 'emp-1', fullName: overrides.fullName ?? 'John Doe', country: 'GHANA' },
  score: 80,
  amount: 1000,
  maxBonus: 2000,
  maxPercentOfSalary: null,
});

const makeScoreGroup = () => ({
  employeeId: 'emp-1',
  primary: {
    id: 'ms-1',
    employee: { id: 'emp-1', fullName: 'John Doe', country: 'GHANA' },
    project: { id: 'proj-1', name: 'Project Alpha' },
    pta: { id: 'pta-1', taScore: 90 },
    periodMonth: 3,
    periodYear: 2025,
    capacityPercent: 100,
    seniorityLevel: 'SA',
    score: 85,
    maxBonus: 2000,
    weightedAmount: 1000,
    numberOfDays: 20,
    computedAt: '2025-03-31T12:00:00Z',
    createdAt: null,
    updatedAt: null,
  },
  extras: [],
});

const makeMonthlyEarnedBonus = (overrides: Partial<{ id: string; maxBonus: number }> = {}) => ({
  id: 'meb-1',
  employee: { id: 'emp-1', fullName: 'John Doe', country: 'GHANA' },
  periodMonth: 3,
  periodYear: 2025,
  score: 85,
  amount: 1000,
  maxBonus: 2000,
  seniorityLevel: 'SA',
  ...overrides,
});

const mockBonusService = {
  scores: vi.fn<() => ReturnType<typeof makeScoreGroup>[]>(() => []),
  meta: vi.fn(() => ({ totalPages: 3, totalElements: 25 })),
  loading: vi.fn(() => false),
  computing: vi.fn(() => false),
  lastComputedAt: vi.fn(() => null),
  maxPercentOfSalaryMap: vi.fn(() => new Map<string, number>()),
  earnedBonusScoreMap: vi.fn(() => new Map<string, number>()),
  earnedBonusMaxBonusMap: vi.fn(() => new Map<string, number>()),
  monthlyEarnedBonuses: vi.fn<() => ReturnType<typeof makeMonthlyEarnedBonus>[]>(() => []),
  monthlyEarnedBonusesMeta: vi.fn(() => ({ totalPages: 1, totalElements: 0, currentPage: 0 })),
  monthlyLoading: vi.fn(() => false),
  selectedEmployeeMonthlyBonuses: vi.fn<() => ReturnType<typeof makeMonthlyEarnedBonus>[]>(
    () => [],
  ),
  selectedEmployeeMonthlyLoading: vi.fn(() => false),
  load: vi.fn().mockResolvedValue(undefined),
  compute: vi.fn().mockResolvedValue(undefined),
  loadMaxPercentOfSalaryMap: vi.fn().mockResolvedValue(undefined),
  updateMaxPercentOfSalary: vi.fn().mockResolvedValue(undefined),
  loadMonthlyEarnedBonuses: vi.fn().mockResolvedValue(undefined),
  loadSelectedEmployeeMonthlyBonuses: vi.fn().mockResolvedValue(undefined),
  overrideBonusCap: vi.fn().mockResolvedValue(undefined),
};

const makeBonusPeriodsList = () => [
  {
    id: 'bp-1',
    code: 'BP-2026-Q1',
    startDate: '2026-01-01',
    endDate: '2026-03-31',
    status: 'FINANCE_REVIEW',
  },
  {
    id: 'bp-2',
    code: 'BP-2026-Q2',
    startDate: '2026-04-01',
    endDate: '2026-06-30',
    status: 'COMPUTING',
  },
];

const bonusPeriodsSignal = signal(makeBonusPeriodsList());

const mockBonusPeriodService = {
  bonusPeriods: bonusPeriodsSignal,
  load: vi.fn().mockResolvedValue(undefined),
  submitFinanceApproval: vi.fn(async (id: string) => {
    bonusPeriodsSignal.update((list) =>
      list.map((bp) => (bp.id === id ? { ...bp, status: 'FINALIZED' } : bp)),
    );
  }),
  finalizeStaffingCaps: vi.fn().mockResolvedValue(undefined),
  getFinanceApprovalLog: vi.fn().mockResolvedValue({
    id: 'audit-1',
    actor: { id: 'user-1', fullName: 'Augustin', email: 'augustin@example.com' },
    entityType: 'BONUS_PERIOD',
    entityId: 'bp-1',
    action: 'APPROVE',
    beforeState: null,
    afterState: null,
    stateDiff: null,
    performedAt: '2026-07-29T10:00:00Z',
  }),
};

const mockBonusScoresService = {
  bonuses: vi.fn<() => ReturnType<typeof makeEarnedBonus>[]>(() => []),
  bonusesLoading: vi.fn(() => false),
  bonusesMeta: vi.fn(() => ({ totalPages: 2, totalElements: 15 })),
  projectMap: vi.fn(() => new Map<string, string>()),
  seniorityMap: vi.fn(() => new Map<string, string>()),
  loadEarnedBonuses: vi.fn().mockResolvedValue(undefined),
  loadEnrichmentData: vi.fn().mockResolvedValue(undefined),
};

const mockToast = { success: vi.fn(), error: vi.fn() };

const mockUserService = { role: vi.fn(() => 'STAFFING_TEAM') };

describe('BonusCalculatorStore', () => {
  let store: InstanceType<typeof BonusCalculatorStore>;

  beforeEach(() => {
    vi.clearAllMocks();
    bonusPeriodsSignal.set(makeBonusPeriodsList());
    mockBonusPeriodService.getFinanceApprovalLog.mockResolvedValue({
      id: 'audit-1',
      actor: { id: 'user-1', fullName: 'Augustin', email: 'augustin@example.com' },
      entityType: 'BONUS_PERIOD',
      entityId: 'bp-1',
      action: 'APPROVE',
      beforeState: null,
      afterState: null,
      stateDiff: null,
      performedAt: '2026-07-29T10:00:00Z',
    });
    mockBonusService.scores.mockReturnValue([]);
    mockBonusService.maxPercentOfSalaryMap.mockReturnValue(new Map());
    mockBonusService.earnedBonusScoreMap.mockReturnValue(new Map());
    mockBonusService.earnedBonusMaxBonusMap.mockReturnValue(new Map());
    mockBonusService.monthlyEarnedBonuses.mockReturnValue([]);
    mockBonusService.monthlyEarnedBonusesMeta.mockReturnValue({
      totalPages: 1,
      totalElements: 0,
      currentPage: 0,
    });
    mockBonusScoresService.bonuses.mockReturnValue([]);
    mockBonusScoresService.projectMap.mockReturnValue(new Map());
    mockBonusScoresService.seniorityMap.mockReturnValue(new Map());
    mockUserService.role.mockReturnValue('STAFFING_TEAM');
    TestBed.configureTestingModule({
      providers: [
        BonusCalculatorStore,
        { provide: BonusCalculatorService, useValue: mockBonusService },
        { provide: BonusPeriodService, useValue: mockBonusPeriodService },
        { provide: BonusScoresService, useValue: mockBonusScoresService },
        { provide: ToastService, useValue: mockToast },
        { provide: UserService, useValue: mockUserService },
      ],
    });
    store = TestBed.inject(BonusCalculatorStore);
  });

  describe('initial state', () => {
    it('bonusPeriodId starts as null', () => {
      expect(store.bonusPeriodId()).toBeNull();
    });

    it('employeeSearch starts as empty string', () => {
      expect(store.employeeSearch()).toBe('');
    });

    it('selectedMonth starts as empty string', () => {
      expect(store.selectedMonth()).toBe('');
    });

    it('currentPage starts at 1', () => {
      expect(store.currentPage()).toBe(1);
    });

    it('selectedEmployee starts as null', () => {
      expect(store.selectedEmployee()).toBeNull();
    });

    it('isEditingSalary starts as false', () => {
      expect(store.isEditingSalary()).toBe(false);
    });

    it('savingSalary starts as false', () => {
      expect(store.savingSalary()).toBe(false);
    });

    it('calls bonusPeriodService.load on init', () => {
      expect(mockBonusPeriodService.load).toHaveBeenCalled();
    });
  });

  describe('bonusPeriodOptions computed', () => {
    it('includes "All Bonus Periods" as first option', () => {
      const options = store.bonusPeriodOptions();
      expect(options[0]).toEqual({ value: '', label: 'All Bonus Periods' });
    });

    it('maps bonus periods from service to options', () => {
      const options = store.bonusPeriodOptions();
      expect(options).toHaveLength(3);
      expect(options[1]).toEqual({ value: 'bp-1', label: 'BP-2026-Q1' });
    });
  });

  describe('derived service computeds', () => {
    it('totalPages delegates to service.meta() when staffingView is scores', async () => {
      await store.setStaffingView(StaffingView.Scores);
      expect(store.totalPages()).toBe(3);
    });

    it('totalElements delegates to service.meta() when staffingView is scores', async () => {
      await store.setStaffingView(StaffingView.Scores);
      expect(store.totalElements()).toBe(25);
    });

    it('totalPages/totalElements delegate to service.monthlyEarnedBonusesMeta() (server-paginated) when staffingView is bonuses', () => {
      mockBonusService.monthlyEarnedBonusesMeta.mockReturnValue({
        totalPages: 4,
        totalElements: 33,
        currentPage: 0,
      });
      expect(store.staffingView()).toBe(StaffingView.Bonuses);
      expect(store.totalElements()).toBe(33);
      expect(store.totalPages()).toBe(4);
    });

    it('loading delegates to service.loading()', () => {
      expect(store.loading()).toBe(false);
    });

    it('computing delegates to service.computing()', () => {
      expect(store.computing()).toBe(false);
    });

    it('lastComputedAt delegates to service.lastComputedAt()', () => {
      expect(store.lastComputedAt()).toBeNull();
    });

    it('maxPercentOfSalaryMap delegates to service.maxPercentOfSalaryMap()', () => {
      mockBonusService.maxPercentOfSalaryMap.mockReturnValue(new Map([['emp-1', 12.5]]));
      expect(store.maxPercentOfSalaryMap().get('emp-1')).toBe(12.5);
    });

    it('maxBonusMap delegates to service.earnedBonusMaxBonusMap()', () => {
      mockBonusService.earnedBonusMaxBonusMap.mockReturnValue(new Map([['emp-1', 2000]]));
      expect(store.maxBonusMap().get('emp-1')).toBe(2000);
    });

    it('monthlyEarnedBonusesLoading delegates to service.monthlyLoading()', () => {
      expect(store.monthlyEarnedBonusesLoading()).toBe(false);
    });

    it('monthlyEarnedBonuses delegates to service.monthlyEarnedBonuses()', () => {
      expect(store.monthlyEarnedBonuses()).toEqual([]);
    });

    it('paginatedMonthlyEarnedBonusGroups groups the full list by employee and slices to the current page', () => {
      mockBonusService.monthlyEarnedBonuses.mockReturnValue([
        makeMonthlyEarnedBonus({ id: 'meb-1' }),
        makeMonthlyEarnedBonus({ id: 'meb-2' }),
      ]);
      const groups = store.paginatedMonthlyEarnedBonusGroups();
      expect(groups).toHaveLength(1);
      expect(groups[0].extras).toHaveLength(1);
    });

    it('modalLoading delegates to service.selectedEmployeeMonthlyLoading()', () => {
      expect(store.modalLoading()).toBe(false);
    });

    it('selectedEmployeeMonthlyBonuses delegates to service.selectedEmployeeMonthlyBonuses()', () => {
      expect(store.selectedEmployeeMonthlyBonuses()).toEqual([]);
    });
  });

  describe('hasMissingMaxSalaries computed', () => {
    it('is true when an employee anywhere in the bonus period has no max % of salary set — even outside the currently loaded page', () => {
      // earnedBonusScoreMap covers the whole period (2 employees); maxPercentOfSalaryMap
      // only has 1 of them — the missing one need not be on the currently loaded page.
      mockBonusService.earnedBonusScoreMap.mockReturnValue(
        new Map([
          ['emp-1', 85],
          ['emp-2', 70],
        ]),
      );
      mockBonusService.maxPercentOfSalaryMap.mockReturnValue(new Map([['emp-1', 12.5]]));
      expect(store.hasMissingMaxSalaries()).toBe(true);
    });

    it('is false when every employee in the bonus period has a max % of salary set', () => {
      mockBonusService.earnedBonusScoreMap.mockReturnValue(new Map([['emp-1', 85]]));
      mockBonusService.maxPercentOfSalaryMap.mockReturnValue(new Map([['emp-1', 12.5]]));
      expect(store.hasMissingMaxSalaries()).toBe(false);
    });

    it('is false when there are no earned bonuses yet', () => {
      mockBonusService.earnedBonusScoreMap.mockReturnValue(new Map());
      mockBonusService.maxPercentOfSalaryMap.mockReturnValue(new Map());
      expect(store.hasMissingMaxSalaries()).toBe(false);
    });
  });

  describe('isFinanceView computed / setViewMode()', () => {
    it('is false for a Staffing user regardless of viewMode', () => {
      mockUserService.role.mockReturnValue('STAFFING_TEAM');
      store.setViewMode('finance');
      expect(store.isFinanceView()).toBe(false);
    });

    it('is true for a Finance user even when viewMode is left at staffing', () => {
      mockUserService.role.mockReturnValue('FINANCE');
      expect(store.viewMode()).toBe('staffing');
      expect(store.isFinanceView()).toBe(true);
    });

    it('is false for an Admin viewing the staffing tab', () => {
      mockUserService.role.mockReturnValue('ADMIN');
      store.setViewMode('staffing');
      expect(store.isFinanceView()).toBe(false);
    });

    it('is true for an Admin viewing the finance tab', () => {
      mockUserService.role.mockReturnValue('ADMIN');
      store.setViewMode('finance');
      expect(store.isFinanceView()).toBe(true);
    });

    it('reloads scores with the current page for an Admin who just switched to the finance tab', async () => {
      mockUserService.role.mockReturnValue('ADMIN');
      await store.goToPage(2);
      mockBonusService.load.mockClear();
      store.setViewMode('finance');
      await store.goToPage(2);
      expect(mockBonusService.load).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }));
    });
  });

  describe('initialize()', () => {
    it('sets bonusPeriodId', async () => {
      await store.initialize('bp-1');
      expect(store.bonusPeriodId()).toBe('bp-1');
    });

    it('resets selectedMonth and currentPage', async () => {
      await store.filterByMonth('3');
      await store.goToPage(2);
      await store.initialize('bp-1');
      expect(store.selectedMonth()).toBe('');
      expect(store.currentPage()).toBe(1);
    });

    it('accepts null bonusPeriodId', async () => {
      await store.initialize(null);
      expect(store.bonusPeriodId()).toBeNull();
    });

    it('loads only monthly earned bonuses for the default Staffing (Bonuses) view', async () => {
      mockBonusService.load.mockClear();
      mockBonusService.loadMaxPercentOfSalaryMap.mockClear();
      mockBonusService.loadMonthlyEarnedBonuses.mockClear();
      mockBonusScoresService.loadEarnedBonuses.mockClear();
      mockBonusScoresService.loadEnrichmentData.mockClear();

      await store.initialize('bp-1');

      expect(mockBonusService.loadMonthlyEarnedBonuses).toHaveBeenCalledWith(
        expect.objectContaining({ bonusPeriodId: 'bp-1', page: 1 }),
      );
      expect(mockBonusService.load).not.toHaveBeenCalled();
      expect(mockBonusService.loadMaxPercentOfSalaryMap).not.toHaveBeenCalled();
      expect(mockBonusScoresService.loadEarnedBonuses).not.toHaveBeenCalled();
      expect(mockBonusScoresService.loadEnrichmentData).not.toHaveBeenCalled();
    });

    it('skips the monthly earned bonus fetch when no bonus period is selected', async () => {
      mockBonusService.loadMonthlyEarnedBonuses.mockClear();
      await store.initialize(null);
      expect(mockBonusService.loadMonthlyEarnedBonuses).not.toHaveBeenCalled();
    });

    it('loads scores and max % of salary (not monthly earned bonuses) for a Finance user', async () => {
      mockUserService.role.mockReturnValue('FINANCE');
      mockBonusService.load.mockClear();
      mockBonusService.loadMaxPercentOfSalaryMap.mockClear();
      mockBonusService.loadMonthlyEarnedBonuses.mockClear();

      await store.initialize('bp-1');

      expect(mockBonusService.load).toHaveBeenCalledWith(
        expect.objectContaining({ bonusPeriodId: 'bp-1', page: 1 }),
      );
      expect(mockBonusService.loadMaxPercentOfSalaryMap).toHaveBeenCalledWith('bp-1');
      expect(mockBonusService.loadMonthlyEarnedBonuses).not.toHaveBeenCalled();
    });
  });

  describe('selectBonusPeriod()', () => {
    it('updates bonusPeriodId', async () => {
      await store.selectBonusPeriod('bp-2');
      expect(store.bonusPeriodId()).toBe('bp-2');
    });

    it('treats empty string as null', async () => {
      await store.selectBonusPeriod('');
      expect(store.bonusPeriodId()).toBeNull();
    });

    it('resets selectedMonth and currentPage', async () => {
      await store.filterByMonth('6');
      await store.goToPage(3);
      await store.selectBonusPeriod('bp-1');
      expect(store.selectedMonth()).toBe('');
      expect(store.currentPage()).toBe(1);
    });

    it('loads only monthly earned bonuses for the default Staffing (Bonuses) view', async () => {
      mockBonusService.load.mockClear();
      mockBonusService.loadMaxPercentOfSalaryMap.mockClear();
      mockBonusService.loadMonthlyEarnedBonuses.mockClear();
      mockBonusScoresService.loadEarnedBonuses.mockClear();

      await store.selectBonusPeriod('bp-2');

      expect(mockBonusService.loadMonthlyEarnedBonuses).toHaveBeenCalledWith(
        expect.objectContaining({ bonusPeriodId: 'bp-2' }),
      );
      expect(mockBonusService.load).not.toHaveBeenCalled();
      expect(mockBonusService.loadMaxPercentOfSalaryMap).not.toHaveBeenCalled();
      expect(mockBonusScoresService.loadEarnedBonuses).not.toHaveBeenCalled();
    });

    it('skips the monthly earned bonus fetch when the resolved bonusPeriodId is null', async () => {
      mockBonusService.loadMonthlyEarnedBonuses.mockClear();
      await store.selectBonusPeriod('');
      expect(mockBonusService.loadMonthlyEarnedBonuses).not.toHaveBeenCalled();
    });

    it('loads scores and max % of salary for a Finance user', async () => {
      mockUserService.role.mockReturnValue('FINANCE');
      mockBonusService.load.mockClear();
      mockBonusService.loadMaxPercentOfSalaryMap.mockClear();

      await store.selectBonusPeriod('bp-2');

      expect(mockBonusService.load).toHaveBeenCalledWith(
        expect.objectContaining({ bonusPeriodId: 'bp-2' }),
      );
      expect(mockBonusService.loadMaxPercentOfSalaryMap).toHaveBeenCalledWith('bp-2');
    });
  });

  describe('searchEmployees()', () => {
    it('updates employeeSearch', async () => {
      await store.searchEmployees('Alice');
      expect(store.employeeSearch()).toBe('Alice');
    });

    it('resets currentPage to 1', async () => {
      await store.goToPage(2);
      await store.searchEmployees('Bob');
      expect(store.currentPage()).toBe(1);
    });

    it('calls service.load with the search term', async () => {
      mockBonusService.load.mockClear();
      await store.searchEmployees('Kwame');
      expect(mockBonusService.load).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'Kwame' }),
      );
    });

    it('passes null search for empty string', async () => {
      mockBonusService.load.mockClear();
      await store.searchEmployees('');
      expect(mockBonusService.load).toHaveBeenCalledWith(expect.objectContaining({ search: null }));
    });
  });

  describe('filterByMonth()', () => {
    it('sets selectedMonth', async () => {
      await store.filterByMonth('6');
      expect(store.selectedMonth()).toBe('6');
    });

    it('resets currentPage to 1', async () => {
      await store.goToPage(3);
      await store.filterByMonth('3');
      expect(store.currentPage()).toBe(1);
    });

    it('passes numeric month to service.load', async () => {
      mockBonusService.load.mockClear();
      await store.filterByMonth('3');
      expect(mockBonusService.load).toHaveBeenCalledWith(
        expect.objectContaining({ periodMonth: 3 }),
      );
    });

    it('passes null for empty month string', async () => {
      mockBonusService.load.mockClear();
      await store.filterByMonth('');
      expect(mockBonusService.load).toHaveBeenCalledWith(
        expect.objectContaining({ periodMonth: null }),
      );
    });
  });

  describe('goToPage()', () => {
    it('sets currentPage', async () => {
      await store.goToPage(2);
      expect(store.currentPage()).toBe(2);
    });

    it('calls service.load with the new page when staffingView is scores', async () => {
      await store.setStaffingView(StaffingView.Scores);
      mockBonusService.load.mockClear();
      await store.goToPage(2);
      expect(mockBonusService.load).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }));
    });

    it('does not call service.load when staffingView is bonuses (a different table)', async () => {
      mockBonusService.load.mockClear();
      await store.goToPage(2);
      expect(mockBonusService.load).not.toHaveBeenCalled();
    });

    it('calls service.loadMonthlyEarnedBonuses with the new page when staffingView is bonuses (server-side pagination)', async () => {
      mockBonusService.loadMonthlyEarnedBonuses.mockClear();
      await store.goToPage(2);
      expect(mockBonusService.loadMonthlyEarnedBonuses).toHaveBeenCalledWith(
        expect.objectContaining({ page: 2 }),
      );
    });

    it('calls service.load with the new page for a Finance user even when staffingView is left at its default', async () => {
      mockUserService.role.mockReturnValue('FINANCE');
      mockBonusService.load.mockClear();
      await store.goToPage(2);
      expect(mockBonusService.load).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }));
    });
  });

  describe('nextPage()', () => {
    it('increments currentPage', async () => {
      await store.setStaffingView(StaffingView.Scores);
      await store.nextPage();
      expect(store.currentPage()).toBe(2);
    });

    it('increments currentPage for a Finance user even when the monthly earned bonus list (an unrelated table) has only one group', async () => {
      mockUserService.role.mockReturnValue('FINANCE');
      mockBonusService.monthlyEarnedBonuses.mockReturnValue([makeMonthlyEarnedBonus()]);
      expect(store.totalPages()).toBe(3);
      await store.nextPage();
      expect(store.currentPage()).toBe(2);
    });

    it('does not exceed totalPages (3)', async () => {
      await store.setStaffingView(StaffingView.Scores);
      await store.goToPage(3);
      await store.nextPage();
      expect(store.currentPage()).toBe(3);
    });
  });

  describe('prevPage()', () => {
    it('decrements currentPage', async () => {
      await store.goToPage(2);
      await store.prevPage();
      expect(store.currentPage()).toBe(1);
    });

    it('does not go below page 1', async () => {
      await store.prevPage();
      expect(store.currentPage()).toBe(1);
    });
  });

  describe('computeScores()', () => {
    it('shows error toast when bonusPeriodId is null', async () => {
      await store.computeScores();
      expect(mockToast.error).toHaveBeenCalledWith(
        'Please select a Bonus Period to compute scores.',
      );
      expect(mockBonusService.compute).not.toHaveBeenCalled();
    });

    it('calls service.compute with the bonusPeriodId', async () => {
      await store.initialize('bp-1');
      mockBonusService.compute.mockClear();
      await store.computeScores();
      expect(mockBonusService.compute).toHaveBeenCalledWith('bp-1');
    });

    it('shows success toast after computing', async () => {
      await store.initialize('bp-1');
      await store.computeScores();
      expect(mockToast.success).toHaveBeenCalledWith('Monthly scores computed successfully.');
    });

    it('reloads only the monthly earned bonus list for the default Staffing (Bonuses) view', async () => {
      await store.initialize('bp-1');
      mockBonusService.load.mockClear();
      mockBonusService.loadMaxPercentOfSalaryMap.mockClear();
      mockBonusService.loadMonthlyEarnedBonuses.mockClear();
      mockBonusScoresService.loadEarnedBonuses.mockClear();
      mockBonusScoresService.loadEnrichmentData.mockClear();

      await store.computeScores();

      expect(mockBonusService.loadMonthlyEarnedBonuses).toHaveBeenCalledWith(
        expect.objectContaining({ bonusPeriodId: 'bp-1' }),
      );
      expect(mockBonusService.load).not.toHaveBeenCalled();
      expect(mockBonusService.loadMaxPercentOfSalaryMap).not.toHaveBeenCalled();
      expect(mockBonusScoresService.loadEarnedBonuses).not.toHaveBeenCalled();
      expect(mockBonusScoresService.loadEnrichmentData).not.toHaveBeenCalled();
    });

    it('reloads scores and max % of salary for a Finance user', async () => {
      mockUserService.role.mockReturnValue('FINANCE');
      await store.initialize('bp-1');
      mockBonusService.load.mockClear();
      mockBonusService.loadMaxPercentOfSalaryMap.mockClear();
      mockBonusService.loadMonthlyEarnedBonuses.mockClear();

      await store.computeScores();

      expect(mockBonusService.load).toHaveBeenCalled();
      expect(mockBonusService.loadMaxPercentOfSalaryMap).toHaveBeenCalledWith('bp-1');
      expect(mockBonusService.loadMonthlyEarnedBonuses).not.toHaveBeenCalled();
    });

    it('shows the success toast only after the monthly earned bonus refetch resolves', async () => {
      await store.initialize('bp-1');
      let resolveReload: (() => void) | undefined;
      mockBonusService.loadMonthlyEarnedBonuses.mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            resolveReload = resolve;
          }),
      );
      mockToast.success.mockClear();

      const computePromise = store.computeScores();
      await Promise.resolve();
      expect(mockToast.success).not.toHaveBeenCalled();

      resolveReload?.();
      await computePromise;
      expect(mockToast.success).toHaveBeenCalledWith('Monthly scores computed successfully.');
    });

    it('discards any active cap edits so stale IDs cannot be saved after recompute', async () => {
      await store.initialize('bp-1');
      mockBonusService.monthlyEarnedBonuses.mockReturnValueOnce([
        makeMonthlyEarnedBonus({ id: 'old-meb-1' }),
      ]);
      store.enterEditCap();
      expect(store.isEditingCap()).toBe(true);
      expect(Object.keys(store.capEdits()).length).toBeGreaterThan(0);

      await store.computeScores();

      expect(store.isEditingCap()).toBe(false);
      expect(store.capEdits()).toEqual({});
    });
  });

  describe('piMonthOptions computed', () => {
    it('returns only All Months when no bonus period selected', () => {
      const options = store.piMonthOptions();
      expect(options).toEqual([{ value: '', label: 'All Months' }]);
    });

    it('returns month options for the selected bonus period', async () => {
      await store.initialize('bp-1');
      const options = store.piMonthOptions();
      expect(options.length).toBeGreaterThan(1);
      expect(options[0]).toEqual({ value: '', label: 'All Months' });
    });
  });

  describe('bonusPeriodLabel computed', () => {
    it('returns null when no bonus period selected', () => {
      expect(store.bonusPeriodLabel()).toBeNull();
    });

    it('includes the bonus period code when a period is selected', async () => {
      await store.initialize('bp-1');
      const label = store.bonusPeriodLabel();
      expect(label).toContain('BP-2026-Q1');
    });
  });

  describe('setEmployeeSearch()', () => {
    it('updates employeeSearch without reloading', () => {
      mockBonusService.load.mockClear();
      store.setEmployeeSearch('Partial');
      expect(store.employeeSearch()).toBe('Partial');
      expect(mockBonusService.load).not.toHaveBeenCalled();
    });
  });

  describe('selectEmployee()', () => {
    it('sets selectedEmployee from the item, using the backend cumulative score when available', async () => {
      mockBonusService.earnedBonusScoreMap.mockReturnValue(new Map([['emp-1', 91.2]]));
      await store.selectEmployee(makeScoreGroup().primary);
      expect(store.selectedEmployee()).toEqual({
        id: 'emp-1',
        fullName: 'John Doe',
        seniorityLevel: 'SA',
        score: 91.2,
      });
    });

    it('falls back to the item score when no cumulative score is mapped', async () => {
      await store.selectEmployee(makeScoreGroup().primary);
      expect(store.selectedEmployee()?.score).toBe(85);
    });

    it('calls service.loadSelectedEmployeeMonthlyBonuses with employeeId and bonusPeriodId', async () => {
      mockBonusService.loadSelectedEmployeeMonthlyBonuses.mockClear();
      await store.initialize('bp-1');
      await store.selectEmployee(makeScoreGroup().primary);
      expect(mockBonusService.loadSelectedEmployeeMonthlyBonuses).toHaveBeenCalledWith({
        employeeId: 'emp-1',
        bonusPeriodId: 'bp-1',
      });
    });

    it('does not overwrite the full monthlyEarnedBonuses list', async () => {
      mockBonusService.loadMonthlyEarnedBonuses.mockClear();
      await store.initialize('bp-1');
      mockBonusService.loadMonthlyEarnedBonuses.mockClear();
      await store.selectEmployee(makeScoreGroup().primary);
      expect(mockBonusService.loadMonthlyEarnedBonuses).not.toHaveBeenCalled();
    });
  });

  describe('closeModal()', () => {
    it('clears selectedEmployee', async () => {
      await store.selectEmployee(makeScoreGroup().primary);
      store.closeModal();
      expect(store.selectedEmployee()).toBeNull();
    });
  });

  describe('enterEditSalary()', () => {
    it('seeds salaryEdits from maxPercentOfSalaryMap for each employee in scores', () => {
      mockBonusService.scores.mockReturnValue([makeScoreGroup()]);
      mockBonusService.maxPercentOfSalaryMap.mockReturnValue(new Map([['emp-1', 12.5]]));
      store.enterEditSalary();
      expect(store.isEditingSalary()).toBe(true);
      expect(store.salaryEdits()).toEqual({ 'emp-1': '12.5' });
    });

    it('seeds an empty string when no mapped value exists', () => {
      mockBonusService.scores.mockReturnValue([makeScoreGroup()]);
      store.enterEditSalary();
      expect(store.salaryEdits()).toEqual({ 'emp-1': '' });
    });
  });

  describe('cancelEditSalary()', () => {
    it('clears editing state', () => {
      mockBonusService.scores.mockReturnValue([makeScoreGroup()]);
      store.enterEditSalary();
      store.cancelEditSalary();
      expect(store.isEditingSalary()).toBe(false);
      expect(store.salaryEdits()).toEqual({});
    });
  });

  describe('onSalaryEdit()', () => {
    it('updates salaryEdits for the employee', () => {
      store.onSalaryEdit('emp-1', '15');
      expect(store.salaryEdits()['emp-1']).toBe('15');
    });

    it('sets a Required error for an empty value', () => {
      store.onSalaryEdit('emp-1', '');
      expect(store.salaryEditErrors()['emp-1']).toBe('Required');
    });

    it('sets an error for a value that is not greater than 0', () => {
      store.onSalaryEdit('emp-1', '0');
      expect(store.salaryEditErrors()['emp-1']).toBe('Must be greater than 0');
    });

    it('sets an error for a value exceeding 99,999,999', () => {
      store.onSalaryEdit('emp-1', '100000000');
      expect(store.salaryEditErrors()['emp-1']).toBe('Amount cannot exceed 99,999,999');
    });

    it('clears the error for a valid value', () => {
      store.onSalaryEdit('emp-1', '15');
      expect(store.salaryEditErrors()['emp-1']).toBe('');
    });
  });

  describe('saveSalaryEdits()', () => {
    it('does nothing when bonusPeriodId is null', async () => {
      store.onSalaryEdit('emp-1', '15');
      await store.saveSalaryEdits();
      expect(mockBonusService.updateMaxPercentOfSalary).not.toHaveBeenCalled();
    });

    it('shows an error toast and does not save when there are validation errors', async () => {
      await store.initialize('bp-1');
      store.onSalaryEdit('emp-1', '0');
      await store.saveSalaryEdits();
      expect(mockToast.error).toHaveBeenCalledWith(
        'Please fix the highlighted errors before saving.',
      );
      expect(mockBonusService.updateMaxPercentOfSalary).not.toHaveBeenCalled();
    });

    it('calls service.updateMaxPercentOfSalary with valid entries', async () => {
      await store.initialize('bp-1');
      store.onSalaryEdit('emp-1', '15');
      await store.saveSalaryEdits();
      expect(mockBonusService.updateMaxPercentOfSalary).toHaveBeenCalledWith('bp-1', [
        { employeeId: 'emp-1', maxPercentOfSalary: 15 },
      ]);
    });

    it('exits edit mode after a successful save', async () => {
      await store.initialize('bp-1');
      store.onSalaryEdit('emp-1', '15');
      await store.saveSalaryEdits();
      expect(store.isEditingSalary()).toBe(false);
    });

    it('shows a success toast after saving', async () => {
      await store.initialize('bp-1');
      store.onSalaryEdit('emp-1', '15');
      await store.saveSalaryEdits();
      expect(mockToast.success).toHaveBeenCalledWith('Max % of Salary updated successfully.');
    });
  });

  describe('setStaffingView()', () => {
    it('updates staffingView', () => {
      store.setStaffingView(StaffingView.Scores);
      expect(store.staffingView()).toBe(StaffingView.Scores);
    });

    it('exits cap-edit mode when switching away from the bonuses view', async () => {
      await store.initialize('bp-1');
      mockBonusService.monthlyEarnedBonuses.mockReturnValue([makeMonthlyEarnedBonus()]);
      store.enterEditCap();
      expect(store.isEditingCap()).toBe(true);
      store.setStaffingView(StaffingView.Scores);
      expect(store.isEditingCap()).toBe(false);
      expect(store.capEdits()).toEqual({});
    });

    it('leaves cap-edit state untouched when staying on the bonuses view', async () => {
      await store.initialize('bp-1');
      mockBonusService.monthlyEarnedBonuses.mockReturnValue([makeMonthlyEarnedBonus()]);
      store.enterEditCap();
      store.setStaffingView(StaffingView.Bonuses);
      expect(store.isEditingCap()).toBe(true);
    });
  });

  describe('enterEditCap()', () => {
    it('does nothing when no bonus period is selected', () => {
      mockBonusService.monthlyEarnedBonuses.mockReturnValue([makeMonthlyEarnedBonus()]);
      store.enterEditCap();
      expect(store.isEditingCap()).toBe(false);
    });

    it('seeds capEdits with the current maxBonus for each monthly earned bonus', async () => {
      await store.initialize('bp-1');
      mockBonusService.monthlyEarnedBonuses.mockReturnValue([
        makeMonthlyEarnedBonus({ id: 'meb-1', maxBonus: 2000 }),
        makeMonthlyEarnedBonus({ id: 'meb-2', maxBonus: 1500 }),
      ]);
      store.enterEditCap();
      expect(store.isEditingCap()).toBe(true);
      expect(store.capEdits()).toEqual({ 'meb-1': '2000', 'meb-2': '1500' });
    });
  });

  describe('cancelEditCap()', () => {
    it('clears editing state', async () => {
      await store.initialize('bp-1');
      mockBonusService.monthlyEarnedBonuses.mockReturnValue([makeMonthlyEarnedBonus()]);
      store.enterEditCap();
      store.cancelEditCap();
      expect(store.isEditingCap()).toBe(false);
      expect(store.capEdits()).toEqual({});
    });
  });

  describe('onCapEdit()', () => {
    it('updates capEdits for the given mebId', () => {
      store.onCapEdit('meb-1', '2500');
      expect(store.capEdits()['meb-1']).toBe('2500');
    });

    it('sets a Required error for an empty value', () => {
      store.onCapEdit('meb-1', '');
      expect(store.capEditErrors()['meb-1']).toBe('Required');
    });

    it('sets an error for a value that is not greater than 0', () => {
      store.onCapEdit('meb-1', '0');
      expect(store.capEditErrors()['meb-1']).toBe('Must be greater than 0');
    });

    it('clears the error for a valid value', () => {
      store.onCapEdit('meb-1', '2500');
      expect(store.capEditErrors()['meb-1']).toBe('');
    });
  });

  describe('saveCapEdits()', () => {
    it('does nothing when bonusPeriodId is null', async () => {
      store.onCapEdit('meb-1', '2500');
      await store.saveCapEdits();
      expect(mockBonusService.overrideBonusCap).not.toHaveBeenCalled();
    });

    it('shows an error toast and does not save when there are validation errors', async () => {
      await store.initialize('bp-1');
      store.onCapEdit('meb-1', '0');
      await store.saveCapEdits();
      expect(mockToast.error).toHaveBeenCalledWith(
        'Please fix the highlighted errors before saving.',
      );
      expect(mockBonusService.overrideBonusCap).not.toHaveBeenCalled();
    });

    it('calls service.overrideBonusCap only with entries whose value actually changed', async () => {
      await store.initialize('bp-1');
      mockBonusService.monthlyEarnedBonuses.mockReturnValue([
        makeMonthlyEarnedBonus({ id: 'meb-1', maxBonus: 2000 }),
        makeMonthlyEarnedBonus({ id: 'meb-2', maxBonus: 1500 }),
      ]);
      store.onCapEdit('meb-1', '2500');
      store.onCapEdit('meb-2', '1500');
      await store.saveCapEdits();
      expect(mockBonusService.overrideBonusCap).toHaveBeenCalledWith('bp-1', [
        { mebId: 'meb-1', newMaxBonus: 2500 },
      ]);
    });

    it('exits edit mode without saving when no entries changed', async () => {
      await store.initialize('bp-1');
      mockBonusService.monthlyEarnedBonuses.mockReturnValue([
        makeMonthlyEarnedBonus({ id: 'meb-1', maxBonus: 2000 }),
      ]);
      store.onCapEdit('meb-1', '2000');
      await store.saveCapEdits();
      expect(mockBonusService.overrideBonusCap).not.toHaveBeenCalled();
      expect(store.isEditingCap()).toBe(false);
    });

    it('shows a success toast and exits edit mode after saving', async () => {
      await store.initialize('bp-1');
      mockBonusService.monthlyEarnedBonuses.mockReturnValue([
        makeMonthlyEarnedBonus({ id: 'meb-1', maxBonus: 2000 }),
      ]);
      store.onCapEdit('meb-1', '2500');
      await store.saveCapEdits();
      expect(mockToast.success).toHaveBeenCalledWith('Bonus cap overridden successfully.');
      expect(store.isEditingCap()).toBe(false);
    });

    it('reloads scores and monthly earned bonuses after saving', async () => {
      await store.initialize('bp-1');
      mockBonusService.monthlyEarnedBonuses.mockReturnValue([
        makeMonthlyEarnedBonus({ id: 'meb-1', maxBonus: 2000 }),
      ]);
      store.onCapEdit('meb-1', '2500');
      mockBonusService.load.mockClear();
      mockBonusService.loadMonthlyEarnedBonuses.mockClear();
      await store.saveCapEdits();
      expect(mockBonusService.load).toHaveBeenCalled();
      expect(mockBonusService.loadMonthlyEarnedBonuses).toHaveBeenCalledWith(
        expect.objectContaining({ bonusPeriodId: 'bp-1' }),
      );
    });
  });

  describe('finalizeBonusPeriod()', () => {
    it('does nothing when no bonus period is selected', async () => {
      await store.finalizeBonusPeriod();
      expect(mockBonusPeriodService.submitFinanceApproval).not.toHaveBeenCalled();
    });

    it('rejects finalizing a bonus period that is not in Finance Review status', async () => {
      await store.selectBonusPeriod('bp-2');
      await store.finalizeBonusPeriod();
      expect(mockBonusPeriodService.submitFinanceApproval).not.toHaveBeenCalled();
      expect(mockToast.error).toHaveBeenCalledWith(
        'Finance approval can only be submitted for periods in Finance Review status.',
      );
    });

    it('submits finance approval and shows a success toast when status is Finance Review', async () => {
      await store.selectBonusPeriod('bp-1');
      await store.finalizeBonusPeriod();
      expect(mockBonusPeriodService.submitFinanceApproval).toHaveBeenCalledWith('bp-1');
      expect(mockToast.success).toHaveBeenCalledWith(
        'BP-2026-Q1 approved. Period is now finalized.',
      );
    });

    it('toggles finalizingBonusPeriod while the request is in flight', async () => {
      await store.selectBonusPeriod('bp-1');
      let resolveApproval!: () => void;
      mockBonusPeriodService.submitFinanceApproval.mockReturnValueOnce(
        new Promise<void>((resolve) => {
          resolveApproval = resolve;
        }),
      );
      const pending = store.finalizeBonusPeriod();
      expect(store.finalizingBonusPeriod()).toBe(true);
      resolveApproval();
      await pending;
      expect(store.finalizingBonusPeriod()).toBe(false);
    });

    it('records who finalized the period and when, sourced from the audit log (finance view)', async () => {
      mockUserService.role.mockReturnValue('FINANCE');
      await store.selectBonusPeriod('bp-1');
      expect(store.finalizedByName()).toBeNull();
      expect(store.finalizedAt()).toBeNull();
      await store.finalizeBonusPeriod();
      TestBed.tick();
      await Promise.resolve();
      await Promise.resolve();
      expect(mockBonusPeriodService.getFinanceApprovalLog).toHaveBeenCalledWith('bp-1');
      expect(store.finalizedByName()).toBe('Augustin');
      expect(store.finalizedAt()).toBe('2026-07-29T10:00:00Z');
    });

    it('does not fetch the finance approval log for Staffing — the banner never renders in their view, and the endpoint is finance-only', async () => {
      mockUserService.role.mockReturnValue('STAFFING_TEAM');
      await store.selectBonusPeriod('bp-1');
      await store.finalizeBonusPeriod();
      TestBed.tick();
      await Promise.resolve();
      await Promise.resolve();
      expect(mockBonusPeriodService.getFinanceApprovalLog).not.toHaveBeenCalled();
      expect(store.finalizedByName()).toBeNull();
      expect(store.finalizedAt()).toBeNull();
    });

    it('does not record finalizer info when finalizing is rejected', async () => {
      await store.selectBonusPeriod('bp-2');
      await store.finalizeBonusPeriod();
      expect(store.finalizedByName()).toBeNull();
      expect(store.finalizedAt()).toBeNull();
    });
  });

  describe('finalizeCaps()', () => {
    it('does nothing when no bonus period is selected', async () => {
      await store.finalizeCaps();
      expect(mockBonusPeriodService.finalizeStaffingCaps).not.toHaveBeenCalled();
    });

    it('rejects finalizing a bonus period that is not in Computing status', async () => {
      await store.selectBonusPeriod('bp-1');
      await store.finalizeCaps();
      expect(mockBonusPeriodService.finalizeStaffingCaps).not.toHaveBeenCalled();
      expect(mockToast.error).toHaveBeenCalledWith(
        'Only a utilization period in Computing status can have caps finalized.',
      );
    });

    it('finalizes caps and shows a success toast when status is Computing', async () => {
      await store.selectBonusPeriod('bp-2');
      await store.finalizeCaps();
      expect(mockBonusPeriodService.finalizeStaffingCaps).toHaveBeenCalledWith('bp-2');
      expect(mockToast.success).toHaveBeenCalledWith(
        'BP-2026-Q2 caps finalized. Pending finance review.',
      );
    });

    it('toggles finalizingCaps while the request is in flight', async () => {
      await store.selectBonusPeriod('bp-2');
      let resolveFinalize!: () => void;
      mockBonusPeriodService.finalizeStaffingCaps.mockReturnValueOnce(
        new Promise<void>((resolve) => {
          resolveFinalize = resolve;
        }),
      );
      const pending = store.finalizeCaps();
      expect(store.finalizingCaps()).toBe(true);
      resolveFinalize();
      await pending;
      expect(store.finalizingCaps()).toBe(false);
    });

    it('closes the confirmation modal once invoked', async () => {
      await store.selectBonusPeriod('bp-2');
      store.openFinalizeCapsConfirm();
      expect(store.isConfirmingFinalizeCaps()).toBe(true);
      await store.finalizeCaps();
      expect(store.isConfirmingFinalizeCaps()).toBe(false);
    });
  });

  describe('openFinalizeCapsConfirm() / cancelFinalizeCapsConfirm()', () => {
    it('isConfirmingFinalizeCaps starts as false', () => {
      expect(store.isConfirmingFinalizeCaps()).toBe(false);
    });

    it('opens the confirmation modal', () => {
      store.openFinalizeCapsConfirm();
      expect(store.isConfirmingFinalizeCaps()).toBe(true);
    });

    it('closes the confirmation modal without finalizing', () => {
      store.openFinalizeCapsConfirm();
      store.cancelFinalizeCapsConfirm();
      expect(store.isConfirmingFinalizeCaps()).toBe(false);
      expect(mockBonusPeriodService.finalizeStaffingCaps).not.toHaveBeenCalled();
    });
  });

  describe('bonus scores view', () => {
    it('filteredBonusScores returns all bonuses when there is no search query', () => {
      mockBonusScoresService.bonuses.mockReturnValue([
        makeEarnedBonus({ id: 'eb-1', fullName: 'John Doe' }),
        makeEarnedBonus({ id: 'eb-2', fullName: 'Jane Smith' }),
      ]);
      expect(store.filteredBonusScores()).toHaveLength(2);
    });

    it('filteredBonusScores filters by employee name', () => {
      mockBonusScoresService.bonuses.mockReturnValue([
        makeEarnedBonus({ id: 'eb-1', fullName: 'John Doe' }),
        makeEarnedBonus({ id: 'eb-2', fullName: 'Jane Smith' }),
      ]);
      store.setEmployeeSearch('jane');
      expect(store.filteredBonusScores().map((b) => b.id)).toEqual(['eb-2']);
    });

    it('loads earned bonuses and enrichment data when switching to the bonus scores view', async () => {
      await store.initialize('bp-1');
      mockBonusScoresService.loadEarnedBonuses.mockClear();
      mockBonusScoresService.loadEnrichmentData.mockClear();

      await store.setStaffingView(StaffingView.BonusScores);

      expect(mockBonusScoresService.loadEarnedBonuses).toHaveBeenCalledWith(
        expect.objectContaining({ bonusPeriodId: 'bp-1' }),
      );
      expect(mockBonusScoresService.loadEnrichmentData).toHaveBeenCalledWith('bp-1');
    });

    it('totalPages/totalElements delegate to the bonus scores meta when staffingView is bonusScores', async () => {
      await store.setStaffingView(StaffingView.BonusScores);
      expect(store.totalPages()).toBe(2);
      expect(store.totalElements()).toBe(15);
    });

    it('goToPage reloads bonus scores when staffingView is bonusScores', async () => {
      await store.setStaffingView(StaffingView.BonusScores);
      mockBonusScoresService.loadEarnedBonuses.mockClear();
      await store.goToPage(2);
      expect(store.currentPage()).toBe(2);
      expect(mockBonusScoresService.loadEarnedBonuses).toHaveBeenCalledWith(
        expect.objectContaining({ page: 2 }),
      );
    });

    describe('selectBonusScoreEmployee()', () => {
      it('sets selectedEmployee from the bonus score item and seniority map', async () => {
        mockBonusScoresService.seniorityMap.mockReturnValue(new Map([['emp-1', 'SA']]));
        await store.selectBonusScoreEmployee(makeEarnedBonus({ fullName: 'John Doe' }));
        expect(store.selectedEmployee()).toEqual({
          id: 'emp-1',
          fullName: 'John Doe',
          seniorityLevel: 'SA',
          score: 80,
        });
      });

      it('loads monthly earned bonuses for the selected employee', async () => {
        await store.initialize('bp-1');
        mockBonusService.loadSelectedEmployeeMonthlyBonuses.mockClear();
        await store.selectBonusScoreEmployee(makeEarnedBonus());
        expect(mockBonusService.loadSelectedEmployeeMonthlyBonuses).toHaveBeenCalledWith({
          employeeId: 'emp-1',
          bonusPeriodId: 'bp-1',
        });
      });

      it('does not overwrite the full monthlyEarnedBonuses list', async () => {
        await store.initialize('bp-1');
        mockBonusService.loadMonthlyEarnedBonuses.mockClear();
        await store.selectBonusScoreEmployee(makeEarnedBonus());
        expect(mockBonusService.loadMonthlyEarnedBonuses).not.toHaveBeenCalled();
      });
    });
  });
});
