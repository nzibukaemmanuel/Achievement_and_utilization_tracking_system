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
import type { DashboardPiItem, WorkforceTrendData } from '@core/types/dashboard.types';
import type { BonusPeriodListItem } from '@core/types/bonus-period.types';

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
    activePiCode: ReturnType<typeof signal<string | null>>;
    activePiId: ReturnType<typeof signal<string | null>>;
    totalProjects: ReturnType<typeof signal<number>>;
    totalInactivePis: ReturnType<typeof signal<number>>;
    recentPis: ReturnType<typeof signal<never[]>>;
    topProjects: ReturnType<typeof signal<never[]>>;
    projectTypeSlices: ReturnType<typeof signal<never[]>>;
    allPiPeriods: ReturnType<typeof signal<DashboardPiItem[]>>;
    justEndedBonusPeriodId: ReturnType<typeof signal<string | null>>;
    justEndedBonusPeriodCode: ReturnType<typeof signal<string | null>>;
    allBonusPeriods: ReturnType<typeof signal<BonusPeriodListItem[]>>;
    workforceTrend: ReturnType<typeof signal<null>>;
    allocationLoading: ReturnType<typeof signal<boolean>>;
    bonusWorkforceTrend: ReturnType<typeof signal<WorkforceTrendData | null>>;
    bonusExpenditureReport: ReturnType<typeof signal<null>>;
    bonusCountryReports: ReturnType<typeof signal<{ country: string; grandTotal: number }[]>>;
    bonusExpenditureLoading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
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
      activePiCode: signal<string | null>(null),
      activePiId: signal<string | null>(null),
      totalProjects: signal(0),
      totalInactivePis: signal(0),
      recentPis: signal([]),
      topProjects: signal([]),
      projectTypeSlices: signal([]),
      allPiPeriods: signal<DashboardPiItem[]>([]),
      justEndedBonusPeriodId: signal<string | null>(null),
      justEndedBonusPeriodCode: signal<string | null>(null),
      allBonusPeriods: signal<BonusPeriodListItem[]>([]),
      workforceTrend: signal(null),
      allocationLoading: signal(false),
      bonusWorkforceTrend: signal<WorkforceTrendData | null>(null),
      bonusExpenditureReport: signal(null),
      bonusCountryReports: signal([]),
      bonusExpenditureLoading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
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
        DashboardStore,
      ],
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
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
      mockService.allBonusPeriods.set([
        makeBonusPeriod({
          id: 'bp-1',
          code: 'BP-26.1',
          startDate: '2026-01-01',
          endDate: '2026-03-31',
        }),
      ]);
      const opts = create().componentInstance['bonusPeriodOptions']();
      expect(opts[0]).toEqual({ value: '', label: 'Filter by BP' });
      expect(opts[1].label).toBe('BP-26.1 (Jan-Mar)');
    });
  });

  describe('BP filter default selection', () => {
    it('defaults selection to the just-ended Bonus Period once the list resolves', () => {
      mockService.justEndedBonusPeriodId.set('bp-9');
      mockService.allBonusPeriods.set([
        makeBonusPeriod({ id: 'bp-1' }),
        makeBonusPeriod({ id: 'bp-9', code: 'BP-26.9' }),
      ]);
      const fixture = create();
      expect(getStore(fixture).selectedBonusPeriod()).toBe('bp-9');
    });

    it('falls back to the first Bonus Period when there is no just-ended one', () => {
      mockService.justEndedBonusPeriodId.set(null);
      mockService.allBonusPeriods.set([makeBonusPeriod({ id: 'bp-1' })]);
      const fixture = create();
      expect(getStore(fixture).selectedBonusPeriod()).toBe('bp-1');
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
});
