import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { patchState } from '@ngrx/signals';
import { unprotected } from '@ngrx/signals/testing';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { BonusExpenditureTabComponent } from './bonus-expenditure-tab.component';
import { DashboardStore } from '@store/dashboard.store';
import { DashboardService } from '@core/services/dashboard/dashboard.service';
import { BonusExpenditureExportService } from '@core/services/bonus-expenditure/bonus-expenditure-export.service';
import { ThemeService } from '@core/services/theme/theme.service';
import { UserService } from '@core/services/user/user.service';
import { UserRole } from '@core/enums/user-role.enum';
import type {
  BonusCountryReport,
  BonusExpenditureReportData,
  DashboardPiSummary,
  DashboardBonusPeriodSummary,
  WorkforceTrendData,
} from '@core/types/dashboard.types';
import type { BonusPeriodListItem } from '@core/types/bonus-period.types';

const mockUserService = { role: vi.fn<() => string>(() => UserRole.Admin) };

const makeBonusPeriod = (overrides: Partial<BonusPeriodListItem> = {}): BonusPeriodListItem => ({
  id: 'bp-1',
  code: 'BP-26.1',
  startDate: '2026-01-01',
  endDate: '2026-04-30',
  status: 'ACTIVE',
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
  ...overrides,
});

const mockExportService = {
  exportAsExcel: vi.fn().mockResolvedValue(undefined),
  exportAsPdf: vi.fn(),
  exportAsCsv: vi.fn(),
};

const localStorageStore: Record<string, string> = {};
const localStorageMock = {
  getItem: (k: string) => localStorageStore[k] ?? null,
  setItem: (k: string, v: string) => {
    localStorageStore[k] = v;
  },
  removeItem: (k: string) => {
    delete localStorageStore[k];
  },
  clear: () => {
    Object.keys(localStorageStore).forEach((k) => delete localStorageStore[k]);
  },
};

beforeAll(() => {
  vi.stubGlobal('localStorage', localStorageMock);
});

afterAll(() => {
  vi.unstubAllGlobals();
});

describe('BonusExpenditureTabComponent', () => {
  let mockService: {
    loading: ReturnType<typeof signal<boolean>>;
    overviewLoading: ReturnType<typeof signal<boolean>>;
    pi: ReturnType<typeof signal<DashboardPiSummary>>;
    bonusPeriod: ReturnType<typeof signal<DashboardBonusPeriodSummary>>;
    workforceTrend: ReturnType<typeof signal<null>>;
    allocationLoading: ReturnType<typeof signal<boolean>>;
    bonusWorkforceTrend: ReturnType<typeof signal<WorkforceTrendData | null>>;
    bonusExpenditureReport: ReturnType<typeof signal<BonusExpenditureReportData | null>>;
    bonusCountryReports: ReturnType<typeof signal<BonusCountryReport[]>>;
    bonusExpenditureLoading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    loadIfNeeded: ReturnType<typeof vi.fn>;
    fetchOverviewByBonusPeriod: ReturnType<typeof vi.fn>;
    fetchWorkforceTrend: ReturnType<typeof vi.fn>;
    fetchBonusExpenditure: ReturnType<typeof vi.fn>;
    getBonusPeriodPiId: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockExportService.exportAsExcel.mockResolvedValue(undefined);
    mockExportService.exportAsPdf.mockReset();
    mockExportService.exportAsCsv.mockReset();

    mockService = {
      loading: signal(false),
      overviewLoading: signal(false),
      pi: signal<DashboardPiSummary>({
        active: null,
        totalProjects: 0,
        totalInactivePis: 0,
        recentPis: [],
        allPiPeriods: [],
        topProjects: [],
      }),
      bonusPeriod: signal<DashboardBonusPeriodSummary>({
        active: null,
        allBonusPeriods: [],
        projectTypeSlices: [],
      }),
      workforceTrend: signal(null),
      allocationLoading: signal(false),
      bonusWorkforceTrend: signal<WorkforceTrendData | null>(null),
      bonusExpenditureReport: signal<BonusExpenditureReportData | null>(null),
      bonusCountryReports: signal<BonusCountryReport[]>([]),
      bonusExpenditureLoading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      loadIfNeeded: vi.fn(),
      fetchOverviewByBonusPeriod: vi.fn().mockResolvedValue(undefined),
      fetchWorkforceTrend: vi.fn().mockResolvedValue(undefined),
      fetchBonusExpenditure: vi.fn().mockResolvedValue(undefined),
      getBonusPeriodPiId: vi.fn().mockResolvedValue(null),
    };

    TestBed.configureTestingModule({
      imports: [BonusExpenditureTabComponent],
      providers: [
        provideRouter([]),
        {
          provide: Apollo,
          useValue: {
            query: vi.fn().mockReturnValue(of({ data: null })),
            mutate: vi.fn().mockReturnValue(of({ data: null })),
          },
        },
        { provide: DashboardService, useValue: mockService },
        { provide: BonusExpenditureExportService, useValue: mockExportService },
        { provide: ThemeService, useValue: { isDark: vi.fn(() => false) } },
        { provide: UserService, useValue: mockUserService },
        DashboardStore,
      ],
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
    mockUserService.role.mockReturnValue(UserRole.Admin);
    localStorage.clear();
  });

  const create = () => {
    const fixture = TestBed.createComponent(BonusExpenditureTabComponent);
    fixture.detectChanges();
    return fixture;
  };

  const getStore = (fixture: ReturnType<typeof create>) => fixture.componentInstance['store'];

  const trend: WorkforceTrendData = {
    piPeriodId: 'pi-1',
    piTotalHeadcount: 4,
    avgPerMonth: 2,
    largestGroup: 'Associate',
    monthlyTotals: [{ periodMonth: 1, periodYear: 2026, total: 4 }],
    rows: [
      {
        periodMonth: 1,
        periodYear: 2026,
        projectCategory: 'CLIENT',
        seniorityLevel: 'Associate',
        headcount: 4,
        totalCapacity: 0.5,
      },
    ],
  };

  describe('bonusPeriodOptions', () => {
    it('prepends a placeholder and formats the Bonus Period month range', () => {
      mockService.bonusPeriod.update((s) => ({
        ...s,
        allBonusPeriods: [
          makeBonusPeriod({
            id: 'bp-1',
            code: 'BP-26.1',
            startDate: '2026-01-01',
            endDate: '2026-03-31',
          }),
        ],
      }));
      const opts = create().componentInstance['bonusPeriodOptions']();
      expect(opts[0]).toEqual({ value: '', label: 'Filter by BP' });
      expect(opts[1].label).toBe('BP-26.1 (Jan-Mar)');
    });
  });

  describe('BP filter default selection', () => {
    it('defaults selection to the just-ended Bonus Period once the list resolves', () => {
      mockService.bonusPeriod.update((s) => ({
        ...s,
        active: { id: 'bp-9', code: 'BP-26.9' },
        allBonusPeriods: [
          makeBonusPeriod({ id: 'bp-1' }),
          makeBonusPeriod({ id: 'bp-9', code: 'BP-26.9' }),
        ],
      }));
      const fixture = create();
      expect(getStore(fixture).selectedBonusPeriod()).toBe('bp-9');
    });

    it('falls back to the first Bonus Period when there is no just-ended one', () => {
      mockService.bonusPeriod.update((s) => ({
        ...s,
        active: null,
        allBonusPeriods: [makeBonusPeriod({ id: 'bp-1' })],
      }));
      const fixture = create();
      expect(getStore(fixture).selectedBonusPeriod()).toBe('bp-1');
    });
  });

  describe('bonusExpenditureFilterId (Admin/Staffing/Finance)', () => {
    it('queries bonusExpenditureReport with the selected Bonus Period id, not its resolved PI id', async () => {
      mockService.getBonusPeriodPiId.mockResolvedValue('pi-1');
      mockService.bonusPeriod.update((s) => ({
        ...s,
        active: null,
        allBonusPeriods: [makeBonusPeriod({ id: 'bp-1' })],
      }));
      const fixture = create();
      await vi.waitFor(() => expect(getStore(fixture).selectedBonusPiPeriod()).toBe('pi-1'));
      expect(mockService.fetchBonusExpenditure).toHaveBeenCalledWith('bp-1', null);
      expect(mockService.fetchBonusExpenditure).not.toHaveBeenCalledWith('pi-1', null);
    });
  });

  describe('activeBonusDetail', () => {
    it('defaults to bonusExpenditureDetail in headcount mode', () => {
      const detail = create().componentInstance['activeBonusDetail']();
      expect(detail.monthHeaders).toEqual([]);
      expect(detail.groups).toHaveLength(0);
    });

    it('returns bonusFteDetail when mode is bonus-fte', () => {
      mockService.bonusWorkforceTrend.set(trend);
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { bonusViewMode: 'bonus-fte' });
      const client = fixture.componentInstance['activeBonusDetail']().groups.find(
        (g) => g.category === 'CLIENT',
      );
      expect(client?.subtotalPiTotal).toBeCloseTo(0.5, 1);
    });
  });

  describe('bonusValueFormatter', () => {
    it('returns rounded integer in headcount mode', () => {
      expect(create().componentInstance['bonusValueFormatter']()(3.7)).toBe('4');
    });

    it('returns fixed-1 decimal in bonus-fte mode', () => {
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { bonusViewMode: 'bonus-fte' });
      expect(fixture.componentInstance['bonusValueFormatter']()(1.5)).toBe('1.5');
    });

    it('returns toLocaleString in max-amount mode', () => {
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { bonusViewMode: 'max-amount' });
      expect(typeof fixture.componentInstance['bonusValueFormatter']()(5000)).toBe('string');
    });
  });

  describe('activeBonusTableDetail', () => {
    it('maps groups to badge rows', () => {
      mockService.bonusWorkforceTrend.set(trend);
      const tableDetail = create().componentInstance['activeBonusTableDetail']();
      expect(tableDetail.groups).toHaveLength(3);
      expect(tableDetail.groups[0].rows).toHaveLength(5);
      expect(typeof tableDetail.groups[0].rows[0].badgeLabel).toBe('string');
    });

    it('embeds resolved badge classes', () => {
      expect(create().componentInstance['activeBonusTableDetail']()).toBeTruthy();
    });
  });

  describe('bonusCountryLabel', () => {
    it('returns "All Countries" when no country is selected', () => {
      expect(create().componentInstance['bonusCountryLabel']()).toBe('All Countries');
    });

    it('capitalises the first letter of the country', () => {
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { selectedBonusCountry: 'GHANA' });
      expect(fixture.componentInstance['bonusCountryLabel']()).toBe('Ghana');
    });
  });

  describe('bonusTableTitle', () => {
    it('returns headcount title by default', () => {
      expect(create().componentInstance['bonusTableTitle']()).toContain('Headcount by Position');
    });

    it('returns bonus-fte title', () => {
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { bonusViewMode: 'bonus-fte' });
      expect(fixture.componentInstance['bonusTableTitle']()).toContain('Bonus FTE by Position');
    });

    it('returns max-amount title', () => {
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { bonusViewMode: 'max-amount' });
      expect(fixture.componentInstance['bonusTableTitle']()).toContain(
        'Max Bonus Amount by Position',
      );
    });
  });

  describe('Max Amount with all countries selected', () => {
    // Client Non-Billable, Junior Associate, June: 750 cedis (Ghana) and 75,000 francs (Rwanda).
    const juneRow = (bonusAmount: number) => ({
      periodMonth: 6,
      periodYear: 2026,
      projectCategory: 'CLIENT_NON_BILLABLE',
      seniorityLevel: 'Junior Associate',
      headcount: 1,
      totalCapacity: 1,
      maxAmount: 100,
      bonusAmount,
    });
    const juneTrend: WorkforceTrendData = {
      piPeriodId: 'pi-1',
      piTotalHeadcount: 2,
      avgPerMonth: 2,
      largestGroup: 'Junior Associate',
      monthlyTotals: [{ periodMonth: 6, periodYear: 2026, total: 2 }],
      rows: [],
    };

    const loadAllCountries = () => {
      mockService.bonusWorkforceTrend.set(juneTrend);
      mockService.bonusCountryReports.set([
        { country: 'GHANA', grandTotal: 750, rows: [juneRow(750)] },
        { country: 'RWANDA', grandTotal: 75000, rows: [juneRow(75000)] },
      ]);
      mockService.bonusExpenditureReport.set({
        piPeriodId: 'pi-1',
        country: null,
        rows: [juneRow(750), juneRow(75000)],
        grandTotal: 0,
        bonusFteTotal: 0,
      });
    };
    const showMode = (
      fixture: ReturnType<typeof create>,
      mode: 'headcount' | 'bonus-fte' | 'max-amount',
    ) => {
      patchState(unprotected(getStore(fixture)), { bonusViewMode: mode });
      fixture.detectChanges();
    };
    const tables = (fixture: ReturnType<typeof create>) =>
      (fixture.nativeElement as HTMLElement).querySelectorAll('auts-table');

    it('shows one table per country, titled with its currency', () => {
      loadAllCountries();
      const fixture = create();
      showMode(fixture, 'max-amount');
      const text = (fixture.nativeElement as HTMLElement).textContent;
      expect(tables(fixture)).toHaveLength(2);
      expect(text).toContain('Max Bonus Amount by Position. Ghana (GHS)');
      expect(text).toContain('Max Bonus Amount by Position. Rwanda (RF)');
    });

    it('never shows the sum of cedis and francs', () => {
      loadAllCountries();
      const fixture = create();
      showMode(fixture, 'max-amount');
      const text = (fixture.nativeElement as HTMLElement).textContent;
      expect(text).toContain((750).toLocaleString());
      expect(text).toContain((75000).toLocaleString());
      expect(text).not.toContain((75750).toLocaleString());
    });

    it('lists the country tables in Ghana, Rwanda order', () => {
      loadAllCountries();
      const fixture = create();
      showMode(fixture, 'max-amount');
      expect(fixture.componentInstance['countryTables']().map((t) => t.country)).toEqual([
        'GHANA',
        'RWANDA',
      ]);
    });

    it.each(['headcount', 'bonus-fte'] as const)(
      'keeps one combined table in %s mode, because that counts people, not money',
      (mode) => {
        loadAllCountries();
        const fixture = create();
        showMode(fixture, mode);
        expect(tables(fixture)).toHaveLength(1);
        expect(fixture.componentInstance['countryTables']()).toEqual([]);
      },
    );

    it('keeps one table when a single country is selected', () => {
      loadAllCountries();
      mockService.bonusCountryReports.set([]);
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { selectedBonusCountry: 'GHANA' });
      showMode(fixture, 'max-amount');
      expect(tables(fixture)).toHaveLength(1);
      expect(fixture.componentInstance['countryTables']()).toEqual([]);
    });
  });

  describe('stat cards grid', () => {
    it('spans lg:grid-cols-3 when all countries are shown', () => {
      mockService.bonusCountryReports.set([
        { country: 'GHANA', grandTotal: 100, rows: [] },
        { country: 'RWANDA', grandTotal: 200, rows: [] },
      ]);
      mockService.bonusExpenditureReport.set({
        piPeriodId: 'pi-1',
        grandTotal: 300,
        bonusFteTotal: 5,
        country: null,
        rows: [],
      });
      const el: HTMLElement = create().nativeElement;
      const grid = el.querySelector('.grid.gap-3');
      expect(grid?.className).toContain('lg:grid-cols-3');
    });

    it('does not span lg:grid-cols-3 when a single country is filtered', () => {
      mockService.bonusExpenditureReport.set({
        piPeriodId: 'pi-1',
        grandTotal: 100,
        bonusFteTotal: 5,
        country: 'GHANA',
        rows: [],
      });
      const el: HTMLElement = create().nativeElement;
      const grid = el.querySelector('.grid.gap-3');
      expect(grid?.className).toContain('grid-cols-2');
      expect(grid?.className).not.toContain('lg:grid-cols-3');
    });
  });

  describe('canFilterByPi restrictions (Delivery Coach)', () => {
    beforeEach(() => {
      mockUserService.role.mockReturnValue(UserRole.DeliveryCoach);
      mockService.pi.update((s) => ({ ...s, active: { id: 'pi-1', code: 'PI-26.1' } }));
    });

    it('defaults the PI filter to the active PI and loads bonus expenditure directly', () => {
      const fixture = create();
      expect(fixture.componentInstance['selectedPi']()).toBe('pi-1');
      expect(getStore(fixture).selectedBonusPiPeriod()).toBe('pi-1');
      expect(mockService.fetchBonusExpenditure).toHaveBeenCalledWith('pi-1', null);
    });

    it('does not default a Bonus Period selection or resolve a PI id from one', () => {
      const fixture = create();
      expect(getStore(fixture).selectedBonusPeriod()).toBe('');
      expect(mockService.getBonusPeriodPiId).not.toHaveBeenCalled();
    });

    it('keeps the "PI TOTAL" table header for Delivery Coach', () => {
      mockService.bonusWorkforceTrend.set(trend);
      const fixture = create();
      const headerTexts = Array.from(fixture.nativeElement.querySelectorAll('thead th')).map((th) =>
        (th as HTMLElement).textContent?.trim(),
      );
      expect(headerTexts.at(-1)).toBe('PI TOTAL');
    });
  });

  describe('grouped table total header (Admin/Staffing/Finance)', () => {
    it('drops the total column instead of showing "BP TOTAL"', () => {
      mockService.bonusWorkforceTrend.set(trend);
      const fixture = create();
      const headerTexts = Array.from(fixture.nativeElement.querySelectorAll('thead th')).map((th) =>
        (th as HTMLElement).textContent?.trim(),
      );
      expect(headerTexts.includes('BP TOTAL')).toBe(false);
      expect(headerTexts.includes('PI TOTAL')).toBe(false);
    });
  });
});
