import { TestBed } from '@angular/core/testing';
import { BonusCalculatorStore } from './bonus-calculator.store';
import { BonusCalculatorService } from '@core/services/bonus-calculator/bonus-calculator.service';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { ToastService } from '@core/services/toast/toast.service';

const makeScoreGroup = () => ({
  employeeId: 'emp-1',
  primary: {
    id: 'ms-1',
    employee: { id: 'emp-1', fullName: 'John Doe' },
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

const mockBonusService = {
  scores: vi.fn<() => ReturnType<typeof makeScoreGroup>[]>(() => []),
  meta: vi.fn(() => ({ totalPages: 3, totalElements: 25 })),
  loading: vi.fn(() => false),
  computing: vi.fn(() => false),
  lastComputedAt: vi.fn(() => null),
  maxPercentOfSalaryMap: vi.fn(() => new Map<string, number>()),
  earnedBonusScoreMap: vi.fn(() => new Map<string, number>()),
  earnedBonusMaxBonusMap: vi.fn(() => new Map<string, number>()),
  monthlyEarnedBonuses: vi.fn<() => unknown[]>(() => []),
  monthlyLoading: vi.fn(() => false),
  load: vi.fn().mockResolvedValue(undefined),
  compute: vi.fn().mockResolvedValue(undefined),
  loadMaxPercentOfSalaryMap: vi.fn().mockResolvedValue(undefined),
  updateMaxPercentOfSalary: vi.fn().mockResolvedValue(undefined),
  loadMonthlyEarnedBonuses: vi.fn().mockResolvedValue(undefined),
};

const mockBonusPeriodService = {
  bonusPeriods: vi.fn(() => [
    { id: 'bp-1', code: 'BP-2026-Q1', startDate: '2026-01-01', endDate: '2026-03-31' },
    { id: 'bp-2', code: 'BP-2026-Q2', startDate: '2026-04-01', endDate: '2026-06-30' },
  ]),
  load: vi.fn().mockResolvedValue(undefined),
};

const mockToast = { success: vi.fn(), error: vi.fn() };

describe('BonusCalculatorStore', () => {
  let store: InstanceType<typeof BonusCalculatorStore>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockBonusService.scores.mockReturnValue([]);
    mockBonusService.maxPercentOfSalaryMap.mockReturnValue(new Map());
    mockBonusService.earnedBonusScoreMap.mockReturnValue(new Map());
    mockBonusService.earnedBonusMaxBonusMap.mockReturnValue(new Map());
    mockBonusService.monthlyEarnedBonuses.mockReturnValue([]);
    TestBed.configureTestingModule({
      providers: [
        BonusCalculatorStore,
        { provide: BonusCalculatorService, useValue: mockBonusService },
        { provide: BonusPeriodService, useValue: mockBonusPeriodService },
        { provide: ToastService, useValue: mockToast },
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
    it('totalPages delegates to service.meta()', () => {
      expect(store.totalPages()).toBe(3);
    });

    it('totalElements delegates to service.meta()', () => {
      expect(store.totalElements()).toBe(25);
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

    it('modalLoading delegates to service.monthlyLoading()', () => {
      expect(store.modalLoading()).toBe(false);
    });

    it('monthlyEarnedBonuses delegates to service.monthlyEarnedBonuses()', () => {
      expect(store.monthlyEarnedBonuses()).toEqual([]);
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

    it('calls service.load with correct params', async () => {
      mockBonusService.load.mockClear();
      await store.initialize('bp-1');
      expect(mockBonusService.load).toHaveBeenCalledWith({
        bonusPeriodId: 'bp-1',
        periodMonth: null,
        search: null,
        page: 1,
      });
    });

    it('calls service.loadMaxPercentOfSalaryMap with the bonusPeriodId', async () => {
      mockBonusService.loadMaxPercentOfSalaryMap.mockClear();
      await store.initialize('bp-1');
      expect(mockBonusService.loadMaxPercentOfSalaryMap).toHaveBeenCalledWith('bp-1');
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

    it('calls service.load', async () => {
      mockBonusService.load.mockClear();
      await store.selectBonusPeriod('bp-2');
      expect(mockBonusService.load).toHaveBeenCalled();
    });

    it('calls service.loadMaxPercentOfSalaryMap with the resolved bonusPeriodId', async () => {
      mockBonusService.loadMaxPercentOfSalaryMap.mockClear();
      await store.selectBonusPeriod('');
      expect(mockBonusService.loadMaxPercentOfSalaryMap).toHaveBeenCalledWith(null);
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

    it('calls service.load with the new page', async () => {
      mockBonusService.load.mockClear();
      await store.goToPage(2);
      expect(mockBonusService.load).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }));
    });
  });

  describe('nextPage()', () => {
    it('increments currentPage', async () => {
      await store.nextPage();
      expect(store.currentPage()).toBe(2);
    });

    it('does not exceed totalPages (3)', async () => {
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

    it('reloads scores after computing', async () => {
      await store.initialize('bp-1');
      mockBonusService.load.mockClear();
      await store.computeScores();
      expect(mockBonusService.load).toHaveBeenCalled();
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

    it('calls service.loadMonthlyEarnedBonuses with employeeId and bonusPeriodId', async () => {
      mockBonusService.loadMonthlyEarnedBonuses.mockClear();
      await store.initialize('bp-1');
      await store.selectEmployee(makeScoreGroup().primary);
      expect(mockBonusService.loadMonthlyEarnedBonuses).toHaveBeenCalledWith({
        employeeId: 'emp-1',
        bonusPeriodId: 'bp-1',
      });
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

    it('sets a range error for values outside 0.01-100', () => {
      store.onSalaryEdit('emp-1', '150');
      expect(store.salaryEditErrors()['emp-1']).toBe('Must be between 0.01 and 100');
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
      store.onSalaryEdit('emp-1', '150');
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
});
