import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { BonusCalculatorStore } from './bonus-calculator.store';
import { BonusCalculatorService } from '@core/services/bonus-calculator/bonus-calculator.service';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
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

describe('BonusCalculatorStore', () => {
  let store: InstanceType<typeof BonusCalculatorStore>;
  let mockService: {
    scores: ReturnType<typeof signal<EmployeeScoreGroup[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    computing: ReturnType<typeof signal<boolean>>;
    meta: ReturnType<typeof signal<PageMeta>>;
    load: ReturnType<typeof vi.fn>;
    compute: ReturnType<typeof vi.fn>;
  };
  let mockPiService: {
    piPeriods: ReturnType<typeof signal<Pi[]>>;
    load: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockService = {
      scores: signal<EmployeeScoreGroup[]>([]),
      loading: signal(false),
      computing: signal(false),
      meta: signal(makeMeta()),
      load: vi.fn().mockResolvedValue(undefined),
      compute: vi.fn().mockResolvedValue(undefined),
    };
    mockPiService = {
      piPeriods: signal<Pi[]>([]),
      load: vi.fn().mockResolvedValue(undefined),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        BonusCalculatorStore,
        { provide: BonusCalculatorService, useValue: mockService },
        { provide: PiService, useValue: mockPiService },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    store = TestBed.inject(BonusCalculatorStore);
  });

  afterEach(() => vi.clearAllMocks());

  // ── Initial state ─────────────────────────────────────────────────────────────

  it('initialises piPeriodId as null', () => {
    expect(store.piPeriodId()).toBeNull();
  });

  it('initialises employeeSearch as empty string', () => {
    expect(store.employeeSearch()).toBe('');
  });

  it('initialises selectedMonth as empty string', () => {
    expect(store.selectedMonth()).toBe('');
  });

  it('initialises currentPage as 1', () => {
    expect(store.currentPage()).toBe(1);
  });

  // ── Computed ──────────────────────────────────────────────────────────────────

  it('loading reflects service.loading()', () => {
    mockService.loading.set(true);
    expect(store.loading()).toBe(true);
  });

  it('computing reflects service.computing()', () => {
    mockService.computing.set(true);
    expect(store.computing()).toBe(true);
  });

  it('filteredScores reflects service.scores()', () => {
    expect(store.filteredScores()).toEqual([]);
  });

  it('totalPages reflects meta.totalPages', () => {
    mockService.meta.set(makeMeta({ totalPages: 5 }));
    expect(store.totalPages()).toBe(5);
  });

  it('totalElements reflects meta.totalElements', () => {
    mockService.meta.set(makeMeta({ totalElements: 42 }));
    expect(store.totalElements()).toBe(42);
  });

  it('piPeriodOptions has "All PI Periods" as first entry when no PIs exist', () => {
    expect(store.piPeriodOptions()[0]).toEqual({ value: '', label: 'All PI Periods' });
    expect(store.piPeriodOptions()).toHaveLength(1);
  });

  it('piPeriodOptions includes loaded PI periods', () => {
    mockPiService.piPeriods.set([makePi({ id: 'pi-1', code: 'PI-25.1' })]);
    expect(store.piPeriodOptions()).toHaveLength(2);
    expect(store.piPeriodOptions()[1]).toEqual({ value: 'pi-1', label: 'PI-25.1' });
  });

  it('selectedPiPeriod is null when no piPeriodId set', () => {
    expect(store.selectedPiPeriod()).toBeNull();
  });

  it('selectedPiPeriod returns the matching PI when piPeriodId is set', async () => {
    mockPiService.piPeriods.set([makePi({ id: 'pi-1' })]);
    await store.selectPiPeriod('pi-1');
    expect(store.selectedPiPeriod()?.id).toBe('pi-1');
  });

  it('piMonthOptions has only "All Months" when no PI is selected', () => {
    expect(store.piMonthOptions()).toEqual([{ value: '', label: 'All Months' }]);
  });

  it('piMonthOptions generates month entries for the PI date range', async () => {
    mockPiService.piPeriods.set([makePi({ startDate: '2025-01-01', endDate: '2025-03-31' })]);
    await store.selectPiPeriod('pi-1');
    const options = store.piMonthOptions();
    expect(options[0]).toEqual({ value: '', label: 'All Months' });
    expect(options).toHaveLength(4); // All Months + Jan + Feb + Mar
  });

  // ── Methods ───────────────────────────────────────────────────────────────────

  it('setEmployeeSearch updates employeeSearch', () => {
    store.setEmployeeSearch('Alice');
    expect(store.employeeSearch()).toBe('Alice');
  });

  it('searchEmployees updates employeeSearch and resets page then calls service.load', async () => {
    await store.searchEmployees('Bob');
    expect(store.employeeSearch()).toBe('Bob');
    expect(store.currentPage()).toBe(1);
    expect(mockService.load).toHaveBeenCalledWith(
      expect.objectContaining({ employeeName: 'Bob', page: 1 }),
    );
  });

  it('selectPiPeriod updates piPeriodId and clears month and page', async () => {
    await store.selectPiPeriod('pi-1');
    expect(store.piPeriodId()).toBe('pi-1');
    expect(store.selectedMonth()).toBe('');
    expect(store.currentPage()).toBe(1);
  });

  it('selectPiPeriod with empty string sets piPeriodId to null', async () => {
    await store.selectPiPeriod('');
    expect(store.piPeriodId()).toBeNull();
  });

  it('filterByMonth updates selectedMonth and reloads', async () => {
    await store.filterByMonth('3');
    expect(store.selectedMonth()).toBe('3');
    expect(mockService.load).toHaveBeenCalledWith(
      expect.objectContaining({ periodMonth: 3, page: 1 }),
    );
  });

  it('filterByMonth with empty string passes null periodMonth', async () => {
    await store.filterByMonth('');
    expect(mockService.load).toHaveBeenCalledWith(expect.objectContaining({ periodMonth: null }));
  });

  it('goToPage sets currentPage and reloads', async () => {
    mockService.meta.set(makeMeta({ totalPages: 5 }));
    await store.goToPage(3);
    expect(store.currentPage()).toBe(3);
    expect(mockService.load).toHaveBeenCalledWith(expect.objectContaining({ page: 3 }));
  });

  it('nextPage increments currentPage and reloads', async () => {
    mockService.meta.set(makeMeta({ totalPages: 5 }));
    await store.nextPage();
    expect(store.currentPage()).toBe(2);
  });

  it('nextPage does not exceed totalPages', async () => {
    mockService.meta.set(makeMeta({ totalPages: 1 }));
    await store.nextPage();
    expect(store.currentPage()).toBe(1);
  });

  it('prevPage decrements currentPage', async () => {
    mockService.meta.set(makeMeta({ totalPages: 5 }));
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
    expect(mockService.compute).not.toHaveBeenCalled();
  });

  it('computeScores calls service.compute and shows success toast', async () => {
    await store.selectPiPeriod('pi-1');
    await store.computeScores();
    expect(mockService.compute).toHaveBeenCalledWith('pi-1');
    expect(mockToast.success).toHaveBeenCalledWith('Monthly scores computed successfully.');
  });

  it('computeScores shows error toast when service.compute throws', async () => {
    mockService.compute.mockRejectedValue(new Error('fail'));
    await store.selectPiPeriod('pi-1');
    await store.computeScores();
    expect(mockToast.error).toHaveBeenCalledWith('Failed to compute monthly scores.');
  });
});
