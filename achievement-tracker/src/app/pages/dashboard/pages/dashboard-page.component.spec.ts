import { vi } from 'vitest';

// Prevent exceljs / jspdf / file-saver from loading into the shared module registry.
// With isolate:false (Angular vitest builder default), an unguarded import of the real
// service module would resolve those heavy libraries before the export-service spec can
// vi.mock() them, causing all its tests to silently receive un-mocked implementations.
vi.mock('@core/services/bonus-expenditure/bonus-expenditure-export.service', () => ({
  BonusExpenditureExportService: class BonusExpenditureExportService {},
}));

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { patchState } from '@ngrx/signals';
import { unprotected } from '@ngrx/signals/testing';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { DashboardPageComponent } from './dashboard-page.component';
import { DashboardService } from '@core/services/dashboard/dashboard.service';
import { BonusExpenditureExportService } from '@core/services/bonus-expenditure/bonus-expenditure-export.service';
import { ThemeService } from '@core/services/theme/theme.service';
import {
  DashboardPiRow,
  DashboardPiItem,
  TopProject,
  ProjectTypeSlice,
  WorkforceTrendData,
  BonusExpenditureReportData,
} from '@core/types/dashboard.types';

const makePiRow = (overrides: Partial<DashboardPiRow> = {}): DashboardPiRow => ({
  id: '1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  createdAt: '2025-01-01',
  status: 'ONGOING',
  ...overrides,
});

const mockThemeService = { isDark: vi.fn(() => false) };

// DashboardPageComponent accesses localStorage directly and DashboardStore injects
// ThemeService which also reads localStorage. Node 26 jsdom doesn't expose localStorage
// by default, so we stub it here for the entire suite.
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

describe('DashboardPageComponent', () => {
  let mockService: {
    loading: ReturnType<typeof signal<boolean>>;
    overviewLoading: ReturnType<typeof signal<boolean>>;
    justEndedPiCode: ReturnType<typeof signal<string | null>>;
    totalProjects: ReturnType<typeof signal<number>>;
    totalInactivePis: ReturnType<typeof signal<number>>;
    totalConfigurations: ReturnType<typeof signal<number>>;
    recentPis: ReturnType<typeof signal<DashboardPiRow[]>>;
    topProjects: ReturnType<typeof signal<TopProject[]>>;
    projectTypeSlices: ReturnType<typeof signal<ProjectTypeSlice[]>>;
    allPiPeriods: ReturnType<typeof signal<DashboardPiItem[]>>;
    workforceTrend: ReturnType<typeof signal<WorkforceTrendData | null>>;
    allocationLoading: ReturnType<typeof signal<boolean>>;
    bonusWorkforceTrend: ReturnType<typeof signal<WorkforceTrendData | null>>;
    bonusExpenditureReport: ReturnType<typeof signal<BonusExpenditureReportData | null>>;
    bonusCountryReports: ReturnType<typeof signal<{ country: string; grandTotal: number }[]>>;
    bonusExpenditureLoading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    fetchOverviewByPi: ReturnType<typeof vi.fn>;
    fetchWorkforceTrend: ReturnType<typeof vi.fn>;
    fetchBonusExpenditure: ReturnType<typeof vi.fn>;
    fetchTopProjectsForPi: ReturnType<typeof vi.fn>;
  };

  const mockApollo = {
    query: vi.fn().mockReturnValue(of({ data: null })),
    mutate: vi.fn().mockReturnValue(of({ data: null })),
  };

  const mockExportService = {
    exportAsExcel: vi.fn().mockResolvedValue(undefined),
    exportAsPdf: vi.fn(),
    exportAsCsv: vi.fn(),
  };

  beforeEach(() => {
    mockExportService.exportAsExcel.mockResolvedValue(undefined);
    mockExportService.exportAsPdf.mockReset();
    mockExportService.exportAsCsv.mockReset();
    mockService = {
      loading: signal(false),
      overviewLoading: signal(false),
      justEndedPiCode: signal<string | null>('PI-25.1'),
      totalProjects: signal(10),
      totalInactivePis: signal(3),
      totalConfigurations: signal(5),
      recentPis: signal<DashboardPiRow[]>([]),
      topProjects: signal<TopProject[]>([]),
      projectTypeSlices: signal<ProjectTypeSlice[]>([]),
      allPiPeriods: signal<DashboardPiItem[]>([]),
      workforceTrend: signal<WorkforceTrendData | null>(null),
      allocationLoading: signal(false),
      bonusWorkforceTrend: signal<WorkforceTrendData | null>(null),
      bonusExpenditureReport: signal<BonusExpenditureReportData | null>(null),
      bonusCountryReports: signal<{ country: string; grandTotal: number }[]>([]),
      bonusExpenditureLoading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      fetchOverviewByPi: vi.fn().mockResolvedValue(undefined),
      fetchWorkforceTrend: vi.fn().mockResolvedValue(undefined),
      fetchBonusExpenditure: vi.fn().mockResolvedValue(undefined),
      fetchTopProjectsForPi: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: mockApollo },
        { provide: DashboardService, useValue: mockService },
        { provide: BonusExpenditureExportService, useValue: mockExportService },
        { provide: ThemeService, useValue: mockThemeService },
      ],
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  const create = () => {
    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    return fixture;
  };

  const getStore = (fixture: ReturnType<typeof create>) => fixture.componentInstance['store'];

  it('renders the Dashboard heading', () => {
    const fixture = create();
    expect(fixture.nativeElement.querySelector('h1')?.textContent?.trim()).toBe('Dashboard');
  });

  it('shows the loading spinner while data is loading', () => {
    mockService.loading.set(true);
    const fixture = create();
    expect(fixture.nativeElement.querySelector('auts-spinner')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('h1')).toBeFalsy();
  });

  it('hides the spinner and shows content when not loading', () => {
    mockService.loading.set(false);
    const fixture = create();
    expect(fixture.nativeElement.querySelector('auts-spinner')).toBeFalsy();
    expect(fixture.nativeElement.querySelector('h1')).toBeTruthy();
  });

  it('renders 4 stat cards', () => {
    const fixture = create();
    const cards = fixture.nativeElement.querySelectorAll('.shadow-card');
    expect(cards.length).toBe(4);
  });

  it('stat cards reflect service signal values', () => {
    mockService.justEndedPiCode.set('PI-26.1');
    mockService.totalProjects.set(42);
    mockService.totalConfigurations.set(7);
    mockService.totalInactivePis.set(12);

    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('PI-26.1');
    expect(el.textContent).toContain('42');
    expect(el.textContent).toContain('7');
    expect(el.textContent).toContain('12');
  });

  it('shows the "—" placeholder when there is no active PI', () => {
    mockService.justEndedPiCode.set(null);
    const fixture = create();
    expect(fixture.nativeElement.textContent).toContain('—');
  });

  it('shows the bar chart empty state when there are no top projects and no PI period selected', () => {
    mockService.topProjects.set([]);
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('No PI period available.');
  });

  it('shows the pie chart empty state when there are no project type slices', () => {
    mockService.projectTypeSlices.set([]);
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('No project data available');
  });

  it('renders the PI table when recent PIs exist', () => {
    mockService.recentPis.set([makePiRow()]);
    const fixture = create();
    expect(fixture.nativeElement.querySelector('auts-table')).toBeTruthy();
  });

  it('calls DashboardService.load() on init via the store hook', () => {
    create();
    expect(mockService.load).toHaveBeenCalledOnce();
  });

  describe('menu toggle', () => {
    it('toggleMenu() sets openMenuId', () => {
      const fixture = create();
      const s = getStore(fixture);
      s.toggleMenu('pi-1');
      expect(s.openMenuId()).toBe('pi-1');
    });

    it('toggleMenu() with the same id closes the menu', () => {
      const fixture = create();
      const s = getStore(fixture);
      patchState(unprotected(s), { openMenuId: 'pi-1' });
      s.toggleMenu('pi-1');
      expect(s.openMenuId()).toBeNull();
    });

    it('closeMenu() sets openMenuId to null', () => {
      const fixture = create();
      const s = getStore(fixture);
      patchState(unprotected(s), { openMenuId: 'pi-1' });
      s.closeMenu();
      expect(s.openMenuId()).toBeNull();
    });
  });

  describe('statusConfig', () => {
    it('maps ONGOING to "Ongoing"', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      expect(comp['statusConfig'].value(makePiRow({ status: 'ONGOING' }))).toBe('Ongoing');
    });

    it('maps UPCOMING to "Upcoming"', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      expect(comp['statusConfig'].value(makePiRow({ status: 'UPCOMING' }))).toBe('Upcoming');
    });

    it('falls back to raw status for unknown values', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      expect(comp['statusConfig'].value(makePiRow({ status: 'CUSTOM' }))).toBe('CUSTOM');
    });
  });

  describe('columns config', () => {
    type CellCol = { header: string; cell: (item: DashboardPiRow) => string };

    it('Name column returns the PI code', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      const nameCol = comp['columns'].find((c) => c.header === 'Name') as CellCol;
      expect(nameCol.cell(makePiRow({ code: 'PI-25.3' }))).toBe('PI-25.3');
    });

    it('Date Created column formats the createdAt date', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      const dateCol = comp['columns'].find((c) => c.header === 'Date Created') as CellCol;
      expect(dateCol.cell(makePiRow({ createdAt: '2025-01-15' }))).toBeTruthy();
    });
  });

  describe('tabClass / badgeClass', () => {
    it('marks the active tab with a bottom border', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      // default active tab is "overview"
      expect(comp['tabClass']('overview')).toContain('border-b-2');
      expect(comp['tabClass']('allocation-trends')).not.toContain('border-b-2');
    });

    it('activeBonusTableDetail embeds resolved badge classes', () => {
      const fixture = create();
      const detail = fixture.componentInstance['activeBonusTableDetail']();
      expect(detail).toBeTruthy();
    });
  });

  describe('piPeriodOptions', () => {
    it('prepends a placeholder and formats the PI month range', () => {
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
      const opts = fixture.componentInstance['piPeriodOptions']();
      expect(opts[0]).toEqual({ value: '', label: 'Filter by PI' });
      expect(opts[1].label).toBe('PI-26.1 (Jan-Mar)');
    });

    it('formats a single month when there is no end date', () => {
      mockService.allPiPeriods.set([
        {
          id: 'pi-2',
          code: 'PI-26.2',
          startDate: '2026-06-01',
          endDate: null,
          status: 'UPCOMING',
          createdAt: '2026-06-01',
        },
      ]);
      const fixture = create();
      const opts = fixture.componentInstance['piPeriodOptions']();
      expect(opts[1].label).toBe('PI-26.2 (Jun)');
    });
  });

  describe('selectTab', () => {
    it('updates the active tab and navigates with query params', () => {
      const fixture = create();
      fixture.componentInstance['selectTab']('allocation-trends');
      expect(getStore(fixture).activeTab()).toBe('allocation-trends');
    });
  });

  describe('allocationChartSubtitle', () => {
    it('returns "Stacked by position" when no PI is selected', () => {
      const fixture = create();
      expect(fixture.componentInstance['allocationChartSubtitle']()).toBe('Stacked by position');
    });

    it('includes PI code and month range when a PI period is selected', () => {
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
      fixture.componentInstance['selectedPiPeriod'].set('pi-1');
      expect(fixture.componentInstance['allocationChartSubtitle']()).toContain('PI-26.1');
    });
  });

  describe('allocationCountryLabel', () => {
    it('returns "All countries" when no country is selected', () => {
      const fixture = create();
      expect(fixture.componentInstance['allocationCountryLabel']()).toBe('All countries');
    });

    it('returns the country value when one is selected', () => {
      const fixture = create();
      fixture.componentInstance['selectedCountry'].set('GHANA');
      expect(fixture.componentInstance['allocationCountryLabel']()).toBe('Ghana');
    });
  });

  describe('chartSubtitle', () => {
    it('returns empty string when no PI is selected', () => {
      const fixture = create();
      expect(fixture.componentInstance['chartSubtitle']()).toBe('');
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
      fixture.componentInstance['selectedPiPeriod'].set('pi-1');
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
      fixture.componentInstance['selectedPiPeriod'].set('pi-2');
      patchState(unprotected(getStore(fixture)), { allocationViewMode: 'team' });
      expect(fixture.componentInstance['chartSubtitle']()).toContain('Stacked by position');
    });
  });

  describe('monthlyTotalsSubtitle', () => {
    it('returns empty string when no PI period is selected', () => {
      const fixture = create();
      expect(fixture.componentInstance['monthlyTotalsSubtitle']()).toBe('');
    });

    it('returns the PI code when a period is selected', () => {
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
      fixture.componentInstance['selectedPiPeriod'].set('pi-1');
      expect(fixture.componentInstance['monthlyTotalsSubtitle']()).toBe('PI-26.1');
    });
  });

  describe('allocation trends (workforce trend)', () => {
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
          seniorityLevel: 'UNMAPPED', // exercises the skip path for unknown seniority codes
          headcount: 9,
          totalCapacity: 10,
        },
      ],
    };

    it('allocationDetail returns an empty shape when no trend is loaded', () => {
      const fixture = create();
      expect(fixture.componentInstance['allocationDetail']()).toEqual({
        monthHeaders: [],
        rows: [],
        monthlyTotals: [],
        grandTotal: 0,
      });
    });

    it('allocationDetail pivots rows by seniority and chronological month', () => {
      mockService.workforceTrend.set(trend);
      const fixture = create();
      const store = getStore(fixture);
      patchState(unprotected(store), { allocationViewMode: 'team' });
      const detail = fixture.componentInstance['allocationDetail']();
      expect(detail.monthHeaders).toEqual(['JAN', 'FEB']);
      expect(detail.rows).toHaveLength(5); // one per seniority level
      expect(detail.monthlyTotals).toEqual([2, 3]);
      expect(detail.grandTotal).toBe(5);

      const junior = detail.rows.find((r) => r.key === 'Junior Associate');
      const associate = detail.rows.find((r) => r.key === 'Associate');
      expect(junior?.counts).toEqual([2, 0]);
      expect(junior?.piTotal).toBe(2);
      expect(associate?.counts).toEqual([0, 3]);
    });

    it('allocationBarData builds one dataset per role with empty data when no trend', () => {
      const fixture = create();
      const store = getStore(fixture);
      patchState(unprotected(store), { allocationViewMode: 'team' });
      const data = fixture.componentInstance['allocationBarData']();
      expect(data.datasets).toHaveLength(5);
      expect(data.datasets.every((d) => (d.data as number[]).length === 0)).toBe(true);
    });

    it('allocationBarData fills datasets and hasAllocationData flips true with a trend', () => {
      mockService.workforceTrend.set(trend);
      const comp = create().componentInstance;
      const data = comp['allocationBarData']();
      expect(data.labels).toEqual(['Feb 2026', 'Jan 2026']);
      expect(comp['hasAllocationData']()).toBe(true);
    });

    it('hasAllocationData is false without a trend', () => {
      expect(create().componentInstance['hasAllocationData']()).toBe(false);
    });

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

    it('allocationDetail pivots rows by project category in project mode', () => {
      mockService.workforceTrend.set(catTrend);
      const fixture = create();
      const store = getStore(fixture);
      patchState(unprotected(store), { allocationViewMode: 'project' });
      const detail = fixture.componentInstance['allocationDetail']();
      expect(detail.monthHeaders).toEqual(['MAR']);
      expect(detail.rows).toHaveLength(3);
      const client = detail.rows.find((r) => r.key === 'CLIENT');
      const internal = detail.rows.find((r) => r.key === 'INTERNAL_APPROVED');
      expect(client?.counts).toEqual([3]);
      expect(internal?.counts).toEqual([2]);
      expect(detail.grandTotal).toBe(5);
    });

    it('allocationTableItems adds id field from key', () => {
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
      const fixture = create();
      const items = fixture.componentInstance['allocationTableItems']();
      expect(items.length).toBeGreaterThan(0);
      expect(items[0].id).toBe(items[0].key);
    });

    it('allocationTableColumns includes Group badge column plus month columns', () => {
      mockService.workforceTrend.set({
        piPeriodId: 'pi-1',
        piTotalHeadcount: 2,
        avgPerMonth: 1,
        largestGroup: 'Associate',
        monthlyTotals: [{ periodMonth: 2, periodYear: 2026, total: 2 }],
        rows: [],
      });
      const fixture = create();
      const cols = fixture.componentInstance['allocationTableColumns']();
      expect(cols[0].header).toBe('Group');
      expect(cols[0].kind).toBe('badge');
      expect(cols[1].header).toBe('FEB');
      expect(cols[cols.length - 1].header).toBe('PI TOTAL');
    });

    it('allocationTableFooter returns null when no month headers', () => {
      const fixture = create();
      expect(fixture.componentInstance['allocationTableFooter']()).toBeNull();
    });

    it('allocationTableFooter returns monthly totals row when trend is loaded', () => {
      mockService.workforceTrend.set({
        piPeriodId: 'pi-1',
        piTotalHeadcount: 5,
        avgPerMonth: 5,
        largestGroup: 'Associate',
        monthlyTotals: [{ periodMonth: 1, periodYear: 2026, total: 5 }],
        rows: [],
      });
      const fixture = create();
      const footer = fixture.componentInstance['allocationTableFooter']();
      expect(footer).not.toBeNull();
      expect(footer![0]).toBe('Monthly Total');
      expect(footer![footer!.length - 1]).toBe('5'); // grandTotal
    });

    it('allocationBarData builds datasets in project mode with a trend', () => {
      mockService.workforceTrend.set(catTrend);
      const fixture = create();
      const store = getStore(fixture);
      patchState(unprotected(store), { allocationViewMode: 'project' });
      const data = fixture.componentInstance['allocationBarData']();
      expect(data.datasets).toHaveLength(3);
      expect(data.labels).toContain('Mar 2026');
    });

    it('allocationBarData returns empty project datasets when no trend', () => {
      const fixture = create();
      const store = getStore(fixture);
      patchState(unprotected(store), { allocationViewMode: 'project' });
      const data = fixture.componentInstance['allocationBarData']();
      expect(data.datasets).toHaveLength(3);
      expect(data.datasets.every((d) => (d.data as number[]).length === 0)).toBe(true);
    });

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

    it('monthlyTotalsLegendItems maps month abbreviations to full names', () => {
      mockService.workforceTrend.set({
        piPeriodId: 'pi-1',
        piTotalHeadcount: 5,
        avgPerMonth: 5,
        largestGroup: 'Associate',
        monthlyTotals: [{ periodMonth: 1, periodYear: 2026, total: 5 }],
        rows: [],
      });
      const fixture = create();
      const items = fixture.componentInstance['monthlyTotalsLegendItems']();
      expect(items[0].month).toBe('January');
      expect(items[0].total).toBe(5);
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

  describe('bonus expenditure', () => {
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

    const report: BonusExpenditureReportData = {
      piPeriodId: 'pi-1',
      country: 'GHANA',
      rows: [
        {
          periodMonth: 1,
          periodYear: 2026,
          projectCategory: 'CLIENT',
          seniorityLevel: 'Associate',
          headcount: 4,
          totalCapacity: 0.5,
          maxAmount: 2000,
          bonusAmount: 1800,
        },
      ],
      grandTotal: 2000,
      bonusFteTotal: 0.5,
    };

    it('bonusExpenditureDetail returns empty detail when no trend', () => {
      const fixture = create();
      const detail = fixture.componentInstance['bonusExpenditureDetail']();
      expect(detail.monthHeaders).toEqual([]);
      expect(detail.groups).toEqual([]);
    });

    it('bonusExpenditureDetail builds groups from trend rows using headcount', () => {
      mockService.bonusWorkforceTrend.set(trend);
      const fixture = create();
      const detail = fixture.componentInstance['bonusExpenditureDetail']();
      expect(detail.monthHeaders).toEqual(['JAN']);
      expect(detail.groups).toHaveLength(3);
      const clientGroup = detail.groups.find((g) => g.category === 'CLIENT');
      expect(clientGroup?.subtotalPiTotal).toBe(4);
    });

    it('bonusFteDetail uses totalCapacity as the value', () => {
      mockService.bonusWorkforceTrend.set(trend);
      const fixture = create();
      const detail = fixture.componentInstance['bonusFteDetail']();
      const client = detail.groups.find((g) => g.category === 'CLIENT');
      expect(client?.subtotalPiTotal).toBeCloseTo(0.5, 1);
    });

    it('bonusMaxAmountDetail returns empty when report is missing', () => {
      mockService.bonusWorkforceTrend.set(trend);
      const fixture = create();
      expect(fixture.componentInstance['bonusMaxAmountDetail']().monthHeaders).toEqual([]);
    });

    it('bonusMaxAmountDetail uses maxAmount from report rows', () => {
      mockService.bonusWorkforceTrend.set(trend);
      mockService.bonusExpenditureReport.set(report);
      const fixture = create();
      const detail = fixture.componentInstance['bonusMaxAmountDetail']();
      const client = detail.groups.find((g) => g.category === 'CLIENT');
      expect(client?.subtotalPiTotal).toBe(2000);
    });

    it('activeBonusDetail returns bonusFteDetail when mode is bonus-fte', () => {
      mockService.bonusWorkforceTrend.set(trend);
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { bonusViewMode: 'bonus-fte' });
      const detail = fixture.componentInstance['activeBonusDetail']();
      const client = detail.groups.find((g) => g.category === 'CLIENT');
      expect(client?.subtotalPiTotal).toBeCloseTo(0.5, 1);
    });

    it('activeBonusDetail returns bonusMaxAmountDetail when mode is max-amount', () => {
      mockService.bonusWorkforceTrend.set(trend);
      mockService.bonusExpenditureReport.set(report);
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { bonusViewMode: 'max-amount' });
      const detail = fixture.componentInstance['activeBonusDetail']();
      const client = detail.groups.find((g) => g.category === 'CLIENT');
      expect(client?.subtotalPiTotal).toBe(2000);
    });

    it('bonusValueFormatter returns rounded integer in headcount mode', () => {
      const fixture = create();
      expect(fixture.componentInstance['bonusValueFormatter']()(3.7)).toBe('4');
    });

    it('bonusValueFormatter returns fixed-1 decimal in bonus-fte mode', () => {
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { bonusViewMode: 'bonus-fte' });
      expect(fixture.componentInstance['bonusValueFormatter']()(1.5)).toBe('1.5');
    });

    it('bonusValueFormatter returns toLocaleString in max-amount mode', () => {
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { bonusViewMode: 'max-amount' });
      expect(typeof fixture.componentInstance['bonusValueFormatter']()(5000)).toBe('string');
    });

    it('activeBonusTableDetail maps groups to badge rows', () => {
      mockService.bonusWorkforceTrend.set(trend);
      const fixture = create();
      const tableDetail = fixture.componentInstance['activeBonusTableDetail']();
      expect(tableDetail.groups).toHaveLength(3);
      expect(tableDetail.groups[0].rows).toHaveLength(5); // one per seniority level
      expect(typeof tableDetail.groups[0].rows[0].badgeLabel).toBe('string');
    });

    it('bonusCountryLabel returns "All Countries" when no country is selected', () => {
      const fixture = create();
      expect(fixture.componentInstance['bonusCountryLabel']()).toBe('All Countries');
    });

    it('bonusCountryLabel capitalises the first letter of the country', () => {
      const fixture = create();
      fixture.componentInstance['selectedBonusCountry'].set('GHANA');
      expect(fixture.componentInstance['bonusCountryLabel']()).toBe('Ghana');
    });

    it('bonusTableTitle returns headcount title by default', () => {
      const fixture = create();
      expect(fixture.componentInstance['bonusTableTitle']()).toContain('Headcount by Position');
    });

    it('bonusTableTitle returns bonus-fte title', () => {
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { bonusViewMode: 'bonus-fte' });
      expect(fixture.componentInstance['bonusTableTitle']()).toContain('Bonus FTE by Position');
    });

    it('bonusTableTitle returns max-amount title', () => {
      const fixture = create();
      patchState(unprotected(getStore(fixture)), { bonusViewMode: 'max-amount' });
      expect(fixture.componentInstance['bonusTableTitle']()).toContain(
        'Max Bonus Amount by Position',
      );
    });
  });

  describe('country filter helpers', () => {
    it('currentCountryLabel defaults to "All countries"', () => {
      expect(create().componentInstance['allocationCountryLabel']()).toBe('All countries');
    });

    it('currentCountryLabel returns "Ghana" when GHANA is selected', () => {
      const fixture = create();
      fixture.componentInstance['selectedCountry'].set('GHANA');
      expect(fixture.componentInstance['allocationCountryLabel']()).toBe('Ghana');
    });

    it('currentCountryLabel returns "Rwanda" when RWANDA is selected', () => {
      const fixture = create();
      fixture.componentInstance['selectedCountry'].set('RWANDA');
      expect(fixture.componentInstance['allocationCountryLabel']()).toBe('Rwanda');
    });

    it('isCountryFiltered is false when no country is selected', () => {
      expect(create().componentInstance['isCountryFiltered']()).toBe(false);
    });

    it('isCountryFiltered is true when a country is selected', () => {
      const fixture = create();
      fixture.componentInstance['selectedCountry'].set('GHANA');
      expect(fixture.componentInstance['isCountryFiltered']()).toBe(true);
    });
  });

  describe('chartSubtitle', () => {
    const piItem: DashboardPiItem = {
      id: 'pi-sub',
      code: 'PI-25.1',
      startDate: '2026-01-01',
      endDate: '2026-03-31',
      status: 'ACTIVE',
      createdAt: '2026-01-01',
    };

    it('returns empty string when no PI period is selected', () => {
      expect(create().componentInstance['chartSubtitle']()).toBe('');
    });

    it('shows "Stacked by position" in team mode', () => {
      mockService.allPiPeriods.set([piItem]);
      const fixture = create();
      fixture.componentInstance['selectedPiPeriod'].set('pi-sub');
      patchState(unprotected(getStore(fixture)), { allocationViewMode: 'team' });
      expect(fixture.componentInstance['chartSubtitle']()).toContain('Stacked by position');
    });

    it('shows "Stacked by project" in project mode', () => {
      mockService.allPiPeriods.set([piItem]);
      const fixture = create();
      fixture.componentInstance['selectedPiPeriod'].set('pi-sub');
      patchState(unprotected(getStore(fixture)), { allocationViewMode: 'project' });
      expect(fixture.componentInstance['chartSubtitle']()).toContain('Stacked by project');
    });
  });

  describe('barData / pieData / barOptions', () => {
    it('barData returns a single dataset with bar colors', () => {
      mockService.topProjects.set([{ name: 'Alpha', score: 80 }]);
      const fixture = create();
      const data = fixture.componentInstance['barData']();
      expect(data.datasets).toHaveLength(1);
      expect(data.datasets[0].data).toEqual([80]);
      expect(data.labels).toEqual(['Alpha']);
    });

    it('barOptions returns options with empty annotations', () => {
      mockService.topProjects.set([{ name: 'Alpha', score: 80 }]);
      const fixture = create();
      const options = fixture.componentInstance['barOptions']();
      expect(options).toBeDefined();
      const annotations = options.plugins?.annotation?.annotations as Record<string, unknown>;
      expect(annotations).toEqual({});
    });

    it('pieData builds datasets from the store pieSeries and pieColors', () => {
      mockService.projectTypeSlices.set([{ label: 'Client Billable', count: 2, percentage: 100 }]);
      const fixture = create();
      const data = fixture.componentInstance['pieData']();
      expect(data.datasets[0].data).toEqual([100]);
      expect(data.labels).toEqual(['Client Billable']);
    });

    it('pieOptions returns a valid options object', () => {
      const options = create().componentInstance['pieOptions']();
      expect(options).toBeDefined();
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

    it('includes Ghana and Rwanda', () => {
      const opts = create().componentInstance['countryOptions']();
      expect(opts).toContainEqual({ value: 'GHANA', label: 'Ghana' });
      expect(opts).toContainEqual({ value: 'RWANDA', label: 'Rwanda' });
    });
  });

  describe('selectedPiCode', () => {
    it('returns empty string when no period is selected', () => {
      expect(create().componentInstance['selectedPiCode']()).toBe('');
    });

    it('returns the code of the selected PI period', () => {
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
      fixture.componentInstance['selectedPiPeriod'].set('pi-1');
      expect(fixture.componentInstance['selectedPiCode']()).toBe('PI-26.1');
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
      const fixture = create();
      const data = fixture.componentInstance['monthlyTotalsData']();
      expect(data.labels).toEqual(['JAN']);
      expect(data.datasets[0].data).toEqual([5]);
    });

    it('returns empty labels when no trend is loaded', () => {
      const data = create().componentInstance['monthlyTotalsData']();
      expect(data.labels).toEqual([]);
      expect(data.datasets[0].data).toEqual([]);
    });
  });

  describe('navigateToPi', () => {
    it('navigates to /pi', () => {
      const fixture = create();
      const spy = vi.spyOn(fixture.componentInstance['router'], 'navigate').mockResolvedValue(true);
      fixture.componentInstance['navigateToPi']();
      expect(spy).toHaveBeenCalledWith(['/pi']);
    });
  });

  describe('navigateToPiDetail', () => {
    it('navigates to /pi/:id', () => {
      const fixture = create();
      const spy = vi.spyOn(fixture.componentInstance['router'], 'navigate').mockResolvedValue(true);
      fixture.componentInstance['navigateToPiDetail'](makePiRow({ id: 'pi-999' }));
      expect(spy).toHaveBeenCalledWith(['/pi', 'pi-999']);
    });
  });

  describe('onDocumentClick', () => {
    it('closes the menu when the click target is not inside a dropdown', () => {
      const fixture = create();
      const s = getStore(fixture);
      patchState(unprotected(s), { openMenuId: 'pi-1' });
      const outsideEl = document.createElement('div');
      fixture.componentInstance['onDocumentClick']({ target: outsideEl } as unknown as Event);
      expect(s.openMenuId()).toBeNull();
    });

    it('keeps the menu open when the click target is inside a dropdown', () => {
      const fixture = create();
      const s = getStore(fixture);
      patchState(unprotected(s), { openMenuId: 'pi-1' });
      const dropdownEl = document.createElement('div');
      dropdownEl.setAttribute('data-dropdown', '');
      fixture.componentInstance['onDocumentClick']({ target: dropdownEl } as unknown as Event);
      expect(s.openMenuId()).toBe('pi-1');
    });

    it('closes the export dropdown when clicking outside data-export-dropdown', () => {
      const fixture = create();
      fixture.componentInstance['exportDropdownOpen'].set(true);
      const outsideEl = document.createElement('div');
      fixture.componentInstance['onDocumentClick']({ target: outsideEl } as unknown as Event);
      expect(fixture.componentInstance['exportDropdownOpen']()).toBe(false);
    });
  });

  describe('onExportFormat', () => {
    it('does nothing when no bonus PI period is selected', async () => {
      const fixture = create();
      await fixture.componentInstance['onExportFormat']('excel');
      expect(mockExportService.exportAsExcel).not.toHaveBeenCalled();
    });

    it('calls exportAsExcel and resets exporting flag on success', async () => {
      const fixture = create();
      fixture.componentInstance['selectedBonusPiPeriod'].set('pi-1');
      await fixture.componentInstance['onExportFormat']('excel');
      expect(mockExportService.exportAsExcel).toHaveBeenCalled();
      expect(fixture.componentInstance['exporting']()).toBe(false);
    });

    it('calls exportAsPdf when format is pdf', async () => {
      const fixture = create();
      fixture.componentInstance['selectedBonusPiPeriod'].set('pi-1');
      await fixture.componentInstance['onExportFormat']('pdf');
      expect(mockExportService.exportAsPdf).toHaveBeenCalled();
      expect(fixture.componentInstance['exporting']()).toBe(false);
    });

    it('calls exportAsCsv when format is csv', async () => {
      const fixture = create();
      fixture.componentInstance['selectedBonusPiPeriod'].set('pi-1');
      await fixture.componentInstance['onExportFormat']('csv');
      expect(mockExportService.exportAsCsv).toHaveBeenCalled();
      expect(fixture.componentInstance['exporting']()).toBe(false);
    });

    it('resets exporting flag even when export throws', async () => {
      mockExportService.exportAsExcel.mockRejectedValueOnce(new Error('fail'));
      const fixture = create();
      fixture.componentInstance['selectedBonusPiPeriod'].set('pi-1');
      await expect(fixture.componentInstance['onExportFormat']('excel')).rejects.toThrow('fail');
      expect(fixture.componentInstance['exporting']()).toBe(false);
    });
  });

  describe('toggleExportDropdown', () => {
    it('opens the dropdown on first click and sets menu position', () => {
      const fixture = create();
      const btn = document.createElement('button');
      const event = new MouseEvent('click');
      Object.defineProperty(event, 'currentTarget', { value: btn, writable: false });
      fixture.componentInstance['toggleExportDropdown'](event);
      expect(fixture.componentInstance['exportDropdownOpen']()).toBe(true);
    });

    it('closes the dropdown when already open', () => {
      const fixture = create();
      const btn = document.createElement('button');
      const event = new MouseEvent('click');
      Object.defineProperty(event, 'currentTarget', { value: btn, writable: false });
      fixture.componentInstance['toggleExportDropdown'](event);
      fixture.componentInstance['toggleExportDropdown'](event);
      expect(fixture.componentInstance['exportDropdownOpen']()).toBe(false);
    });
  });

  describe('bonus activeBonusDetail headcount mode', () => {
    it('defaults to bonusExpenditureDetail in headcount mode', () => {
      const fixture = create();
      const detail = fixture.componentInstance['activeBonusDetail']();
      expect(detail.monthHeaders).toEqual([]);
      expect(detail.groups).toHaveLength(0);
    });
  });

  describe('bonus empty states', () => {
    it('bonusFteDetail returns empty when no trend', () => {
      const detail = create().componentInstance['bonusFteDetail']();
      expect(detail.monthHeaders).toEqual([]);
    });

    it('bonusMaxAmountDetail returns empty when trend is present but report is missing', () => {
      mockService.bonusWorkforceTrend.set({
        piPeriodId: 'pi-1',
        piTotalHeadcount: 2,
        avgPerMonth: 1,
        largestGroup: 'Associate',
        monthlyTotals: [],
        rows: [],
      });
      const detail = create().componentInstance['bonusMaxAmountDetail']();
      expect(detail.monthHeaders).toEqual([]);
    });
  });
});
