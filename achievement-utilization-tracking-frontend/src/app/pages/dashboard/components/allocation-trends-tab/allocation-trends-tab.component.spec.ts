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
import { UserService } from '@core/services/user/user.service';
import { UserRole } from '@core/enums/user-role.enum';
import type {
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
    pi: ReturnType<typeof signal<DashboardPiSummary>>;
    bonusPeriod: ReturnType<typeof signal<DashboardBonusPeriodSummary>>;
    workforceTrend: ReturnType<typeof signal<WorkforceTrendData | null>>;
    allocationLoading: ReturnType<typeof signal<boolean>>;
    bonusWorkforceTrend: ReturnType<typeof signal<null>>;
    bonusExpenditureReport: ReturnType<typeof signal<null>>;
    bonusCountryReports: ReturnType<typeof signal<{ country: string; grandTotal: number }[]>>;
    bonusExpenditureLoading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    loadIfNeeded: ReturnType<typeof vi.fn>;
    fetchOverviewByBonusPeriod: ReturnType<typeof vi.fn>;
    fetchWorkforceTrend: ReturnType<typeof vi.fn>;
    fetchBonusExpenditure: ReturnType<typeof vi.fn>;
    getBonusPeriodPiId: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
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
      workforceTrend: signal<WorkforceTrendData | null>(null),
      allocationLoading: signal(false),
      bonusWorkforceTrend: signal(null),
      bonusExpenditureReport: signal(null),
      bonusCountryReports: signal([]),
      bonusExpenditureLoading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      loadIfNeeded: vi.fn(),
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
    const fixture = TestBed.createComponent(AllocationTrendsTabComponent);
    fixture.detectChanges();
    return fixture;
  };

  const getStore = (fixture: ReturnType<typeof create>) => fixture.componentInstance['store'];

  describe('allocation filter persistence', () => {
    it('restores BP, country, and view mode when the component is recreated', () => {
      mockService.bonusPeriod.update((s) => ({
        ...s,
        allBonusPeriods: [makeBonusPeriod({ id: 'bp-1' }), makeBonusPeriod({ id: 'bp-2' })],
      }));
      const first = create();
      first.componentInstance['selectedBonusPeriod'].set('bp-2');
      first.componentInstance['selectedCountry'].set('GHANA');
      getStore(first).setAllocationViewMode('team');
      first.detectChanges();
      first.destroy();

      const restored = create();
      expect(restored.componentInstance['selectedBonusPeriod']()).toBe('bp-2');
      expect(restored.componentInstance['selectedCountry']()).toBe('GHANA');
      expect(getStore(restored).allocationViewMode()).toBe('team');
    });

    it('restores the selected PI for Delivery Coach when recreated', () => {
      mockUserService.role.mockReturnValue(UserRole.DeliveryCoach);
      mockService.pi.update((s) => ({
        ...s,
        allPiPeriods: [
          {
            id: 'pi-1',
            code: 'PI-26.1',
            startDate: '2026-01-01',
            endDate: '2026-03-31',
            status: 'ACTIVE',
            createdAt: '2026-01-01',
          },
          {
            id: 'pi-2',
            code: 'PI-26.2',
            startDate: '2026-04-01',
            endDate: '2026-06-30',
            status: 'ACTIVE',
            createdAt: '2026-04-01',
          },
        ],
      }));
      const first = create();
      first.componentInstance['selectedPi'].set('pi-2');
      first.detectChanges();
      first.destroy();

      const restored = create();
      expect(restored.componentInstance['selectedPi']()).toBe('pi-2');
    });
  });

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
      const instance = create().componentInstance;
      expect(instance['selectedBonusPeriod']()).toBe('bp-9');
    });

    it('falls back to the first Bonus Period when there is no just-ended one', () => {
      mockService.bonusPeriod.update((s) => ({
        ...s,
        active: null,
        allBonusPeriods: [makeBonusPeriod({ id: 'bp-1' })],
      }));
      const instance = create().componentInstance;
      expect(instance['selectedBonusPeriod']()).toBe('bp-1');
    });
  });

  describe('workforceTrendFilterId (Admin/Staffing/Finance)', () => {
    it('queries workforceTrend with the selected Bonus Period id directly, with no PI resolution', () => {
      const fixture = create();
      fixture.componentInstance['selectedBonusPeriod'].set('bp-1');
      fixture.detectChanges();
      expect(mockService.fetchWorkforceTrend).toHaveBeenCalledWith('bp-1', null, null);
      expect(mockService.getBonusPeriodPiId).not.toHaveBeenCalled();
    });

    it('shows the selected Bonus Period code in the chart subtitle, not a PI code', () => {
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
      const instance = create().componentInstance;
      instance['selectedBonusPeriod'].set('bp-1');
      expect(instance['selectedPeriodCode']()).toBe('BP-26.1');
    });
  });

  describe('allocationChartSubtitle', () => {
    it('returns "Stacked by position" when no PI is selected', () => {
      expect(create().componentInstance['allocationChartSubtitle']()).toBe('Stacked by position');
    });

    it('includes the Bonus Period code and month range when one is selected', () => {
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
      const fixture = create();
      fixture.componentInstance['selectedBonusPeriod'].set('bp-1');
      expect(fixture.componentInstance['allocationChartSubtitle']()).toContain('BP-26.1');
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
      const fixture = create();
      fixture.componentInstance['selectedBonusPeriod'].set('bp-1');
      patchState(unprotected(getStore(fixture)), { allocationViewMode: 'project' });
      expect(fixture.componentInstance['chartSubtitle']()).toContain('Stacked by project');
    });

    it('returns position subtitle in team mode', () => {
      mockService.bonusPeriod.update((s) => ({
        ...s,
        allBonusPeriods: [
          makeBonusPeriod({
            id: 'bp-2',
            code: 'BP-26.2',
            startDate: '2026-04-01',
            endDate: '2026-04-30',
          }),
        ],
      }));
      const fixture = create();
      fixture.componentInstance['selectedBonusPeriod'].set('bp-2');
      patchState(unprotected(getStore(fixture)), { allocationViewMode: 'team' });
      expect(fixture.componentInstance['chartSubtitle']()).toContain('Stacked by position');
    });
  });

  describe('fteSubtitle', () => {
    const selectBonusPeriod = () => {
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
      const fixture = create();
      fixture.componentInstance['selectedBonusPeriod'].set('bp-1');
      return fixture;
    };

    it('returns empty string when no PI is selected', () => {
      expect(create().componentInstance['fteSubtitle']()).toBe('');
    });

    it('leads with "Monthly FTE" followed by the period and its months', () => {
      const subtitle = selectBonusPeriod().componentInstance['fteSubtitle']();
      expect(subtitle.startsWith('Monthly FTE. BP-26.1 (')).toBe(true);
      expect(subtitle.endsWith(')')).toBe(true);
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
    it('includes Group and month columns without a BP total column', () => {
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
      expect(cols.map((column) => column.header)).toEqual(['Group', 'FEB']);
    });

    it('shows PI TOTAL for Delivery Coach', () => {
      mockUserService.role.mockReturnValue(UserRole.DeliveryCoach);
      mockService.workforceTrend.set({
        piPeriodId: 'pi-1',
        piTotalHeadcount: 2,
        avgPerMonth: 1,
        largestGroup: 'Associate',
        monthlyTotals: [{ periodMonth: 2, periodYear: 2026, total: 2 }],
        rows: [],
      });
      const cols = create().componentInstance['allocationTableColumns']();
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
      expect(footer).toEqual(['Monthly Total', '5']);
    });

    it('includes the PI total cell for Delivery Coach', () => {
      mockUserService.role.mockReturnValue(UserRole.DeliveryCoach);
      mockService.workforceTrend.set({
        piPeriodId: 'pi-1',
        piTotalHeadcount: 5,
        avgPerMonth: 5,
        largestGroup: 'Associate',
        monthlyTotals: [{ periodMonth: 1, periodYear: 2026, total: 5 }],
        rows: [],
      });

      expect(create().componentInstance['allocationTableFooter']()).toEqual([
        'Monthly Total',
        '5',
        '5',
      ]);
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

  describe('FTE bar chart', () => {
    it('fteBarData returns empty state when no trend', () => {
      const detail = create().componentInstance['fteBarData']();
      expect(detail.labels).toEqual([]);
      expect(detail.datasets[0].data).toEqual([]);
    });

    it('fteBarData builds sorted labels and FTE totals from trend rows', () => {
      mockService.workforceTrend.set(trend);
      const data = create().componentInstance['fteBarData']();
      expect(data.labels).toEqual(['Jan 2026', 'Feb 2026']);
      expect(data.datasets[0].data).toEqual([20, 10]);
    });

    it('fteBarData gives each month bar its own colour, matching the legend', () => {
      mockService.workforceTrend.set(trend);
      const instance = create().componentInstance;
      const data = instance['fteBarData']();
      const legendColors = instance['fteLegendItems']().map((item) => item.color);
      expect(data.datasets[0].backgroundColor).toEqual(legendColors);
    });

    it('renders the FTE chart as a bar chart', () => {
      mockService.workforceTrend.set(trend);
      const fixture = create();
      const canvases = fixture.nativeElement.querySelectorAll('canvas');
      expect(canvases.length).toBeGreaterThanOrEqual(2);
      expect(fixture.nativeElement.querySelectorAll('canvas[type="doughnut"]')).toHaveLength(0);
    });

    it('fteLegendItems returns empty when no trend', () => {
      expect(create().componentInstance['fteLegendItems']()).toEqual([]);
    });

    it('fteLegendItems returns one entry per month with color', () => {
      mockService.workforceTrend.set(trend);
      const items = create().componentInstance['fteLegendItems']();
      expect(items).toHaveLength(2);
      expect(items[0].month).toBe('Jan 2026');
      expect(items[0].total).toBe(20);
      expect(items[0].color).toBeTruthy();
    });

    it('titles the card "FTE by month"', () => {
      mockService.workforceTrend.set(trend);
      const fixture = create();
      expect(fixture.nativeElement.textContent).toContain('FTE by month');
    });
  });

  describe('monthly FTE totals', () => {
    it('aggregates row capacity separately for each month', () => {
      mockService.workforceTrend.set({
        piPeriodId: 'pi-1',
        piTotalHeadcount: 2,
        avgPerMonth: 1,
        largestGroup: 'Associate',
        monthlyTotals: [
          { periodMonth: 2, periodYear: 2026, total: 1 },
          { periodMonth: 1, periodYear: 2026, total: 1 },
        ],
        rows: [
          {
            periodMonth: 1,
            periodYear: 2026,
            projectCategory: 'X',
            seniorityLevel: 'Associate',
            headcount: 1,
            totalCapacity: 0.75,
          },
          {
            periodMonth: 2,
            periodYear: 2026,
            projectCategory: 'X',
            seniorityLevel: 'Associate',
            headcount: 1,
            totalCapacity: 0.5,
          },
        ],
      });

      const totals = create().componentInstance['monthlyFteTotals']();
      expect(totals.map((month) => month.total)).toEqual([0.75, 0.5]);
    });
  });

  describe('allocationStatCards', () => {
    it('relabels PI TOTAL HEADCOUNT to BP TOTAL HEADCOUNT for Admin/Staffing/Finance', () => {
      mockService.workforceTrend.set({
        piPeriodId: 'pi-1',
        piTotalHeadcount: 42,
        avgPerMonth: 14,
        largestGroup: 'Associate',
        monthlyTotals: [],
        rows: [],
      });
      const cards = create().componentInstance['allocationStatCards']();
      expect(cards[0]).toEqual({ label: 'BP TOTAL HEADCOUNT', value: '42' });
    });

    it('keeps PI TOTAL HEADCOUNT for Delivery Coach', () => {
      mockUserService.role.mockReturnValue(UserRole.DeliveryCoach);
      mockService.workforceTrend.set({
        piPeriodId: 'pi-1',
        piTotalHeadcount: 42,
        avgPerMonth: 14,
        largestGroup: 'Associate',
        monthlyTotals: [],
        rows: [],
      });
      const cards = create().componentInstance['allocationStatCards']();
      expect(cards[0]).toEqual({ label: 'PI TOTAL HEADCOUNT', value: '42' });
    });
  });

  describe('countryOptions', () => {
    it('starts with the All catch-all option', () => {
      const opts = create().componentInstance['countryOptions']();
      expect(opts[0]).toEqual({ value: '', label: 'All' });
    });
  });

  describe('selectedPeriodCode', () => {
    it('returns empty string when no period is selected', () => {
      expect(create().componentInstance['selectedPeriodCode']()).toBe('');
    });

    it('returns the code of the selected Bonus Period', () => {
      mockService.bonusPeriod.update((s) => ({
        ...s,
        allBonusPeriods: [
          makeBonusPeriod({
            id: 'bp-1',
            code: 'BP-26.1',
            startDate: '2026-01-01',
            endDate: '2026-04-30',
          }),
        ],
      }));
      const fixture = create();
      fixture.componentInstance['selectedBonusPeriod'].set('bp-1');
      expect(fixture.componentInstance['selectedPeriodCode']()).toBe('BP-26.1');
    });
  });

  describe('monthlyTotalsSubtitle', () => {
    it('returns empty string when no period is selected', () => {
      expect(create().componentInstance['monthlyTotalsSubtitle']()).toBe('');
    });

    it('returns the Bonus Period code when one is selected', () => {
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
      const fixture = create();
      fixture.componentInstance['selectedBonusPeriod'].set('bp-1');
      expect(fixture.componentInstance['monthlyTotalsSubtitle']()).toBe('BP-26.1');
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
    it('hides the allocation bar and FTE bar tooltips when visible', () => {
      const fixture = create();
      const instance = fixture.componentInstance;
      instance['allocationBarTooltipState'].set({
        visible: true,
        name: 'Alpha',
        value: 1,
        top: 1,
        left: 1,
      });
      instance['fteBarTooltipState'].set({
        visible: true,
        name: 'Beta',
        value: 2,
        top: 2,
        left: 2,
      });

      instance['onWindowScroll']();

      expect(instance['allocationBarTooltipState']().visible).toBe(false);
      expect(instance['fteBarTooltipState']().visible).toBe(false);
    });

    it('is a no-op when tooltips are already hidden', () => {
      const fixture = create();
      const instance = fixture.componentInstance;
      const bar = instance['allocationBarTooltipState']();
      const fteBar = instance['fteBarTooltipState']();

      instance['onWindowScroll']();

      expect(instance['allocationBarTooltipState']()).toBe(bar);
      expect(instance['fteBarTooltipState']()).toBe(fteBar);
    });
  });

  describe('canFilterByPi restrictions (Delivery Coach)', () => {
    beforeEach(() => {
      mockUserService.role.mockReturnValue(UserRole.DeliveryCoach);
      mockService.pi.update((s) => ({ ...s, active: { id: 'pi-1', code: 'PI-26.1' } }));
    });

    it('defaults the PI filter to the active PI and loads workforce trend directly', () => {
      const instance = create().componentInstance;
      expect(instance['selectedPi']()).toBe('pi-1');
      expect(mockService.fetchWorkforceTrend).toHaveBeenCalledWith('pi-1', null, null);
    });

    it('does not resolve a PI id from a Bonus Period selection', () => {
      const instance = create().componentInstance;
      expect(mockService.getBonusPeriodPiId).not.toHaveBeenCalled();
      expect(instance['selectedPi']()).toBe('pi-1');
    });
  });
});
