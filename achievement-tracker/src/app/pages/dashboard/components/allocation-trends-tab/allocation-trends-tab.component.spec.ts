import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { patchState } from '@ngrx/signals';
import { unprotected } from '@ngrx/signals/testing';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AllocationTrendsTabComponent } from './allocation-trends-tab.component';
import { DashboardStore } from '@store/dashboard.store';
import { DashboardService } from '@core/services/dashboard/dashboard.service';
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

const mockCtx = {
  canvas: null as unknown as HTMLCanvasElement,
  clearRect: vi.fn(),
  fillRect: vi.fn(),
  strokeRect: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  translate: vi.fn(),
  rotate: vi.fn(),
  scale: vi.fn(),
  beginPath: vi.fn(),
  closePath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  arc: vi.fn(),
  arcTo: vi.fn(),
  bezierCurveTo: vi.fn(),
  quadraticCurveTo: vi.fn(),
  fill: vi.fn(),
  stroke: vi.fn(),
  clip: vi.fn(),
  isPointInPath: vi.fn().mockReturnValue(false),
  measureText: vi
    .fn()
    .mockReturnValue({ width: 0, actualBoundingBoxAscent: 0, actualBoundingBoxDescent: 0 }),
  setTransform: vi.fn(),
  getTransform: vi.fn().mockReturnValue({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, isIdentity: true }),
  resetTransform: vi.fn(),
  createLinearGradient: vi.fn().mockReturnValue({ addColorStop: vi.fn() }),
  createRadialGradient: vi.fn().mockReturnValue({ addColorStop: vi.fn() }),
  drawImage: vi.fn(),
  putImageData: vi.fn(),
  getImageData: vi.fn().mockReturnValue({ data: new Uint8ClampedArray(4), width: 1, height: 1 }),
  createImageData: vi.fn().mockReturnValue({ data: new Uint8ClampedArray(4), width: 1, height: 1 }),
  setLineDash: vi.fn(),
  getLineDash: vi.fn().mockReturnValue([]),
  fillText: vi.fn(),
  strokeText: vi.fn(),
};

beforeAll(() => {
  vi.stubGlobal('localStorage', localStorageMock);
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue(mockCtx);
});

afterAll(() => {
  vi.unstubAllGlobals();
});

describe('AllocationTrendsTabComponent', () => {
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
    workforceTrend: ReturnType<typeof signal<WorkforceTrendData | null>>;
    allocationLoading: ReturnType<typeof signal<boolean>>;
    bonusWorkforceTrend: ReturnType<typeof signal<null>>;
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
      workforceTrend: signal<WorkforceTrendData | null>(null),
      allocationLoading: signal(false),
      bonusWorkforceTrend: signal(null),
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
      imports: [AllocationTrendsTabComponent],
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
    const fixture = TestBed.createComponent(AllocationTrendsTabComponent);
    fixture.detectChanges();
    return fixture;
  };

  const getStore = (fixture: ReturnType<typeof create>) => fixture.componentInstance['store'];

  const trend: WorkforceTrendData = {
    piPeriodId: 'pi-1',
    piTotalHeadcount: 5,
    avgPerMonth: 2,
    largestGroup: 'Associate',
    monthlyTotals: [
      { periodMonth: 2, periodYear: 2026, total: 3 },
      { periodMonth: 1, periodYear: 2026, total: 2 },
    ],
    rows: [
      {
        periodMonth: 1,
        periodYear: 2026,
        projectCategory: 'X',
        seniorityLevel: 'Junior Associate',
        headcount: 2,
        totalCapacity: 10,
      },
      {
        periodMonth: 2,
        periodYear: 2026,
        projectCategory: 'X',
        seniorityLevel: 'Associate',
        headcount: 3,
        totalCapacity: 10,
      },
      {
        periodMonth: 1,
        periodYear: 2026,
        projectCategory: 'X',
        seniorityLevel: 'UNMAPPED',
        headcount: 9,
        totalCapacity: 10,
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
      const instance = create().componentInstance;
      expect(instance['selectedBonusPeriod']()).toBe('bp-9');
    });

    it('falls back to the first Bonus Period when there is no just-ended one', () => {
      mockService.justEndedBonusPeriodId.set(null);
      mockService.allBonusPeriods.set([makeBonusPeriod({ id: 'bp-1' })]);
      const instance = create().componentInstance;
      expect(instance['selectedBonusPeriod']()).toBe('bp-1');
    });
  });

  describe('resolvedPiPeriodId', () => {
    it('resolves the linked PI period id via the store when the BP selection changes', async () => {
      mockService.getBonusPeriodPiId.mockResolvedValue('pi-1');
      const instance = create().componentInstance;
      instance['selectedBonusPeriod'].set('bp-1');
      await vi.waitFor(() => expect(instance['resolvedPiPeriodId']()).toBe('pi-1'));
      expect(mockService.getBonusPeriodPiId).toHaveBeenCalledWith('bp-1');
    });

    it('clears to empty when the selection is cleared', async () => {
      mockService.getBonusPeriodPiId.mockResolvedValue('pi-1');
      const instance = create().componentInstance;
      instance['selectedBonusPeriod'].set('bp-1');
      await vi.waitFor(() => expect(instance['resolvedPiPeriodId']()).toBe('pi-1'));
      instance['selectedBonusPeriod'].set('');
      await vi.waitFor(() => expect(instance['resolvedPiPeriodId']()).toBe(''));
    });
  });

  describe('allocationChartSubtitle', () => {
    it('returns "Stacked by position" when no PI is selected', () => {
      expect(create().componentInstance['allocationChartSubtitle']()).toBe('Stacked by position');
    });

    it('includes PI code and month range when a Bonus Period linked to that PI is selected', () => {
      mockService.allPiPeriods.set([
        {
          id: 'pi-1',
          code: 'PI-26.1',
          startDate: '2026-01-01',
          endDate: '2026-03-31',
          status: 'ACTIVE',
          createdAt: '2026-01-01',
        },
      ]);
      const fixture = create();
      fixture.componentInstance['resolvedPiPeriodId'].set('pi-1');
      expect(fixture.componentInstance['allocationChartSubtitle']()).toContain('PI-26.1');
    });
  });

  describe('allocationCountryLabel', () => {
    it('returns "All countries" when no country is selected', () => {
      expect(create().componentInstance['allocationCountryLabel']()).toBe('All countries');
    });

    it('returns the country value when one is selected', () => {
      const fixture = create();
      fixture.componentInstance['selectedCountry'].set('GHANA');
      expect(fixture.componentInstance['allocationCountryLabel']()).toBe('Ghana');
    });
  });

  describe('chartSubtitle', () => {
    it('returns empty string when no PI is selected', () => {
      expect(create().componentInstance['chartSubtitle']()).toBe('');
    });

    it('returns project subtitle in project mode', () => {
      mockService.allPiPeriods.set([
        {
          id: 'pi-1',
          code: 'PI-26.1',
          startDate: '2026-01-01',
          endDate: '2026-03-31',
          status: 'ACTIVE',
          createdAt: '2026-01-01',
        },
      ]);
      const fixture = create();
      fixture.componentInstance['resolvedPiPeriodId'].set('pi-1');
      patchState(unprotected(getStore(fixture)), { allocationViewMode: 'project' });
      expect(fixture.componentInstance['chartSubtitle']()).toContain('Stacked by project');
    });

    it('returns position subtitle in team mode', () => {
      mockService.allPiPeriods.set([
        {
          id: 'pi-2',
          code: 'PI-26.2',
          startDate: '2026-04-01',
          endDate: null,
          status: 'UPCOMING',
          createdAt: '2026-04-01',
        },
      ]);
      const fixture = create();
      fixture.componentInstance['resolvedPiPeriodId'].set('pi-2');
      patchState(unprotected(getStore(fixture)), { allocationViewMode: 'team' });
      expect(fixture.componentInstance['chartSubtitle']()).toContain('Stacked by position');
    });
  });

  describe('allocationDetail', () => {
    it('returns an empty shape when no trend is loaded', () => {
      expect(create().componentInstance['allocationDetail']()).toEqual({
        monthHeaders: [],
        rows: [],
        monthlyTotals: [],
        grandTotal: 0,
      });
    });

    it('pivots rows by seniority and chronological month', () => {
      mockService.workforceTrend.set(trend);
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { allocationViewMode: 'team' });
      const detail = fixture.componentInstance['allocationDetail']();
      expect(detail.monthHeaders).toEqual(['JAN', 'FEB']);
      expect(detail.rows).toHaveLength(5);
      expect(detail.monthlyTotals).toEqual([2, 3]);
      expect(detail.grandTotal).toBe(5);

      const junior = detail.rows.find((r) => r.key === 'Junior Associate');
      const associate = detail.rows.find((r) => r.key === 'Associate');
      expect(junior?.counts).toEqual([2, 0]);
      expect(junior?.piTotal).toBe(2);
      expect(associate?.counts).toEqual([0, 3]);
    });

    it('pivots rows by project category in project mode', () => {
      const catTrend: WorkforceTrendData = {
        piPeriodId: 'pi-1',
        piTotalHeadcount: 5,
        avgPerMonth: 2,
        largestGroup: 'CLIENT',
        monthlyTotals: [{ periodMonth: 3, periodYear: 2026, total: 5 }],
        rows: [
          {
            periodMonth: 3,
            periodYear: 2026,
            projectCategory: 'CLIENT',
            seniorityLevel: 'JA',
            headcount: 3,
            totalCapacity: 10,
          },
          {
            periodMonth: 3,
            periodYear: 2026,
            projectCategory: 'INTERNAL_APPROVED',
            seniorityLevel: 'AS',
            headcount: 2,
            totalCapacity: 10,
          },
        ],
      };
      mockService.workforceTrend.set(catTrend);
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { allocationViewMode: 'project' });
      const detail = fixture.componentInstance['allocationDetail']();
      expect(detail.monthHeaders).toEqual(['MAR']);
      expect(detail.rows).toHaveLength(3);
      const client = detail.rows.find((r) => r.key === 'CLIENT');
      const internal = detail.rows.find((r) => r.key === 'INTERNAL_APPROVED');
      expect(client?.counts).toEqual([3]);
      expect(internal?.counts).toEqual([2]);
      expect(detail.grandTotal).toBe(5);
    });
  });

  describe('allocationTableItems', () => {
    it('adds id field from key', () => {
      mockService.workforceTrend.set({
        piPeriodId: 'pi-1',
        piTotalHeadcount: 2,
        avgPerMonth: 1,
        largestGroup: 'Associate',
        monthlyTotals: [{ periodMonth: 1, periodYear: 2026, total: 2 }],
        rows: [
          {
            periodMonth: 1,
            periodYear: 2026,
            projectCategory: 'X',
            seniorityLevel: 'Junior Associate',
            headcount: 2,
            totalCapacity: 10,
          },
        ],
      });
      const items = create().componentInstance['allocationTableItems']();
      expect(items.length).toBeGreaterThan(0);
      expect(items[0].id).toBe(items[0].key);
    });
  });

  describe('allocationTableColumns', () => {
    it('includes Group badge column plus month columns', () => {
      mockService.workforceTrend.set({
        piPeriodId: 'pi-1',
        piTotalHeadcount: 2,
        avgPerMonth: 1,
        largestGroup: 'Associate',
        monthlyTotals: [{ periodMonth: 2, periodYear: 2026, total: 2 }],
        rows: [],
      });
      const cols = create().componentInstance['allocationTableColumns']();
      expect(cols[0].header).toBe('Group');
      expect(cols[0].kind).toBe('badge');
      expect(cols[1].header).toBe('FEB');
      expect(cols[cols.length - 1].header).toBe('PI TOTAL');
    });
  });

  describe('allocationTableFooter', () => {
    it('returns null when no month headers', () => {
      expect(create().componentInstance['allocationTableFooter']()).toBeNull();
    });

    it('returns monthly totals row when trend is loaded', () => {
      mockService.workforceTrend.set({
        piPeriodId: 'pi-1',
        piTotalHeadcount: 5,
        avgPerMonth: 5,
        largestGroup: 'Associate',
        monthlyTotals: [{ periodMonth: 1, periodYear: 2026, total: 5 }],
        rows: [],
      });
      const footer = create().componentInstance['allocationTableFooter']();
      expect(footer).not.toBeNull();
      expect(footer![0]).toBe('Monthly Total');
      expect(footer![footer!.length - 1]).toBe('5');
    });
  });

  describe('allocationBarData', () => {
    it('builds one dataset per role with empty data when no trend', () => {
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { allocationViewMode: 'team' });
      const data = fixture.componentInstance['allocationBarData']();
      expect(data.datasets).toHaveLength(5);
      expect(data.datasets.every((d) => (d.data as number[]).length === 0)).toBe(true);
    });

    it('fills datasets and hasAllocationData flips true with a trend', () => {
      mockService.workforceTrend.set(trend);
      const comp = create().componentInstance;
      const data = comp['allocationBarData']();
      expect(data.labels).toEqual(['Feb 2026', 'Jan 2026']);
      expect(comp['hasAllocationData']()).toBe(true);
    });

    it('hasAllocationData is false without a trend', () => {
      expect(create().componentInstance['hasAllocationData']()).toBe(false);
    });
  });

  describe('allocationLegendItems', () => {
    it('returns one item per seniority level in team mode', () => {
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { allocationViewMode: 'team' });
      const items = fixture.componentInstance['allocationLegendItems']();
      expect(items).toHaveLength(5);
      expect(items[0].label).toBe('Jnr Associate');
    });

    it('returns one item per project category in project mode', () => {
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { allocationViewMode: 'project' });
      const items = fixture.componentInstance['allocationLegendItems']();
      expect(items).toHaveLength(3);
      expect(items[0].label).toBe('Client Billable');
    });
  });

  describe('donut chart', () => {
    it('donutData returns empty state when no trend', () => {
      const detail = create().componentInstance['donutData']();
      expect(detail.labels).toEqual([]);
      expect(detail.datasets[0].data).toEqual([]);
    });

    it('donutData builds sorted labels and totals from monthlyTotals', () => {
      mockService.workforceTrend.set(trend);
      const data = create().componentInstance['donutData']();
      expect(data.labels).toEqual(['Jan 2026', 'Feb 2026']);
      expect(data.datasets[0].data).toEqual([2, 3]);
    });

    it('donutLegendItems returns empty when no trend', () => {
      expect(create().componentInstance['donutLegendItems']()).toEqual([]);
    });

    it('donutLegendItems returns one entry per month with color', () => {
      mockService.workforceTrend.set(trend);
      const items = create().componentInstance['donutLegendItems']();
      expect(items).toHaveLength(2);
      expect(items[0].month).toBe('Jan 2026');
      expect(items[0].total).toBe(2);
      expect(items[0].color).toBeTruthy();
    });
  });

  describe('piTotalHeadcount', () => {
    it('returns 0 when no workforce trend is loaded', () => {
      expect(create().componentInstance['piTotalHeadcount']()).toBe(0);
    });

    it('returns the trend piTotalHeadcount when loaded', () => {
      mockService.workforceTrend.set({
        piPeriodId: 'pi-1',
        piTotalHeadcount: 42,
        avgPerMonth: 14,
        largestGroup: 'Associate',
        monthlyTotals: [],
        rows: [],
      });
      expect(create().componentInstance['piTotalHeadcount']()).toBe(42);
    });
  });

  describe('countryOptions', () => {
    it('starts with the All catch-all option', () => {
      const opts = create().componentInstance['countryOptions']();
      expect(opts[0]).toEqual({ value: '', label: 'All' });
    });
  });

  describe('selectedPiCode', () => {
    it('returns empty string when no period is selected', () => {
      expect(create().componentInstance['selectedPiCode']()).toBe('');
    });

    it('returns the code of the PI period linked to the selected Bonus Period', () => {
      mockService.allPiPeriods.set([
        {
          id: 'pi-1',
          code: 'PI-26.1',
          startDate: '2026-01-01',
          endDate: null,
          status: 'ACTIVE',
          createdAt: '2026-01-01',
        },
      ]);
      const fixture = create();
      fixture.componentInstance['resolvedPiPeriodId'].set('pi-1');
      expect(fixture.componentInstance['selectedPiCode']()).toBe('PI-26.1');
    });
  });

  describe('monthlyTotalsSubtitle', () => {
    it('returns empty string when no PI period is selected', () => {
      expect(create().componentInstance['monthlyTotalsSubtitle']()).toBe('');
    });

    it('returns the PI code when a Bonus Period linked to that PI is selected', () => {
      mockService.allPiPeriods.set([
        {
          id: 'pi-1',
          code: 'PI-26.1',
          startDate: '2026-01-01',
          endDate: '2026-03-31',
          status: 'ACTIVE',
          createdAt: '2026-01-01',
        },
      ]);
      const fixture = create();
      fixture.componentInstance['resolvedPiPeriodId'].set('pi-1');
      expect(fixture.componentInstance['monthlyTotalsSubtitle']()).toBe('PI-26.1');
    });
  });

  describe('monthlyTotalsLegendItems', () => {
    it('maps month abbreviations to full names', () => {
      mockService.workforceTrend.set({
        piPeriodId: 'pi-1',
        piTotalHeadcount: 5,
        avgPerMonth: 5,
        largestGroup: 'Associate',
        monthlyTotals: [{ periodMonth: 1, periodYear: 2026, total: 5 }],
        rows: [],
      });
      const items = create().componentInstance['monthlyTotalsLegendItems']();
      expect(items[0].month).toBe('January');
      expect(items[0].total).toBe(5);
    });
  });

  describe('monthlyTotalsData', () => {
    it('returns a doughnut dataset with month headers as labels', () => {
      mockService.workforceTrend.set({
        piPeriodId: 'pi-1',
        piTotalHeadcount: 5,
        avgPerMonth: 5,
        largestGroup: 'Associate',
        monthlyTotals: [{ periodMonth: 1, periodYear: 2026, total: 5 }],
        rows: [],
      });
      const data = create().componentInstance['monthlyTotalsData']();
      expect(data.labels).toEqual(['JAN']);
      expect(data.datasets[0].data).toEqual([5]);
    });

    it('returns empty labels when no trend is loaded', () => {
      const data = create().componentInstance['monthlyTotalsData']();
      expect(data.labels).toEqual([]);
      expect(data.datasets[0].data).toEqual([]);
    });
  });

  describe('isCountryFiltered', () => {
    it('is false when no country is selected', () => {
      expect(create().componentInstance['isCountryFiltered']()).toBe(false);
    });

    it('is true when a country is selected', () => {
      const fixture = create();
      fixture.componentInstance['selectedCountry'].set('GHANA');
      expect(fixture.componentInstance['isCountryFiltered']()).toBe(true);
    });
  });

  describe('onWindowScroll', () => {
    it('hides the allocation bar and donut tooltips when visible', () => {
      const fixture = create();
      const instance = fixture.componentInstance;
      instance['allocationBarTooltipState'].set({
        visible: true,
        name: 'Alpha',
        value: 1,
        top: 1,
        left: 1,
      });
      instance['donutTooltipState'].set({ visible: true, name: 'Beta', value: 2, top: 2, left: 2 });

      instance['onWindowScroll']();

      expect(instance['allocationBarTooltipState']().visible).toBe(false);
      expect(instance['donutTooltipState']().visible).toBe(false);
    });

    it('is a no-op when tooltips are already hidden', () => {
      const fixture = create();
      const instance = fixture.componentInstance;
      const bar = instance['allocationBarTooltipState']();
      const donut = instance['donutTooltipState']();

      instance['onWindowScroll']();

      expect(instance['allocationBarTooltipState']()).toBe(bar);
      expect(instance['donutTooltipState']()).toBe(donut);
    });
  });
});
