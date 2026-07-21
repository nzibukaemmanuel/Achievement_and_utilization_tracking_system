import { TestBed } from '@angular/core/testing';
import { BonusCalculatorStore } from './bonus-calculator.store';
import { BonusCalculatorService } from '@core/services/bonus-calculator/bonus-calculator.service';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { ToastService } from '@core/services/toast/toast.service';

const mockBonusService = {
  scores: vi.fn(() => []),
  meta: vi.fn(() => ({ totalPages: 3, totalElements: 25 })),
  loading: vi.fn(() => false),
  computing: vi.fn(() => false),
  lastComputedAt: vi.fn(() => null),
  load: vi.fn().mockResolvedValue(undefined),
  compute: vi.fn().mockResolvedValue(undefined),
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
});
