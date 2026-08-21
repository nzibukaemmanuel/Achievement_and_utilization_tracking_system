import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { vi } from 'vitest';
import type { Chart, TooltipModel } from 'chart.js';
import { OverviewTabComponent } from './overview-tab.component';
import { DashboardStore } from '@store/dashboard.store';
import { DashboardService } from '@core/services/dashboard/dashboard.service';
import { ThemeService } from '@core/services/theme/theme.service';
import { UserService } from '@core/services/user/user.service';
import { UserRole } from '@core/enums/user-role.enum';
import type {
  DashboardPiRow,
  DashboardPiSummary,
  DashboardBonusPeriodSummary,
} from '@core/types/dashboard.types';
import type { BonusPeriodListItem } from '@core/types/bonus-period.types';

const makePiRow = (overrides: Partial<DashboardPiRow> = {}): DashboardPiRow => ({
  id: '1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  createdAt: '2025-01-01',
  status: 'ONGOING',
  ...overrides,
});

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

const mockThemeService = { isDark: vi.fn(() => false) };

const mockUserService = { role: vi.fn<() => string>(() => UserRole.Admin) };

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

describe('OverviewTabComponent', () => {
  let mockService: {
    loading: ReturnType<typeof signal<boolean>>;
    overviewLoading: ReturnType<typeof signal<boolean>>;
    pi: ReturnType<typeof signal<DashboardPiSummary>>;
    bonusPeriod: ReturnType<typeof signal<DashboardBonusPeriodSummary>>;
    workforceTrend: ReturnType<typeof signal<null>>;
    allocationLoading: ReturnType<typeof signal<boolean>>;
    bonusWorkforceTrend: ReturnType<typeof signal<null>>;
    bonusExpenditureReport: ReturnType<typeof signal<null>>;
    bonusCountryReports: ReturnType<typeof signal<{ country: string; grandTotal: number }[]>>;
    bonusExpenditureLoading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    loadIfNeeded: ReturnType<typeof vi.fn>;
    fetchOverviewByBonusPeriod: ReturnType<typeof vi.fn>;
    fetchTopProjectsForPi: ReturnType<typeof vi.fn>;
    fetchWorkforceTrend: ReturnType<typeof vi.fn>;
    fetchBonusExpenditure: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockService = {
      loading: signal(false),
      overviewLoading: signal(false),
      pi: signal<DashboardPiSummary>({
        active: { id: 'pi-1', code: 'PI-25.1' },
        totalProjects: 10,
        totalInactivePis: 3,
        recentPis: [],
        allPiPeriods: [],
        topProjects: [],
      }),
      bonusPeriod: signal<DashboardBonusPeriodSummary>({
        active: { id: 'bp-1', code: 'BP-26.1' },
        allBonusPeriods: [],
        projectTypeSlices: [],
      }),
      workforceTrend: signal(null),
      allocationLoading: signal(false),
      bonusWorkforceTrend: signal(null),
      bonusExpenditureReport: signal(null),
      bonusCountryReports: signal([]),
      bonusExpenditureLoading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      loadIfNeeded: vi.fn(),
      fetchOverviewByBonusPeriod: vi.fn().mockResolvedValue(undefined),
      fetchTopProjectsForPi: vi.fn().mockResolvedValue(undefined),
      fetchWorkforceTrend: vi.fn().mockResolvedValue(undefined),
      fetchBonusExpenditure: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      imports: [OverviewTabComponent],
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
        { provide: ThemeService, useValue: mockThemeService },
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
    const fixture = TestBed.createComponent(OverviewTabComponent);
    fixture.detectChanges();
    return fixture;
  };

  it('renders 4 stat cards', () => {
    const fixture = create();
    const cards = fixture.nativeElement.querySelectorAll('.shadow-card');
    expect(cards.length).toBe(4);
  });

  it('stat cards reflect service signal values', () => {
    mockService.pi.update((s) => ({
      ...s,
      active: { id: 'pi-2', code: 'PI-26.1' },
      totalProjects: 42,
      totalInactivePis: 12,
    }));
    mockService.bonusPeriod.update((s) => ({ ...s, active: { id: 'bp-2', code: 'BP-26.1' } }));
    const el: HTMLElement = create().nativeElement;
    expect(el.textContent).toContain('PI-26.1');
    expect(el.textContent).toContain('42');
    expect(el.textContent).toContain('BP-26.1');
    expect(el.textContent).toContain('12');
  });

  it('shows the "—" placeholder when there is no active PI or Bonus Period', () => {
    mockService.pi.update((s) => ({ ...s, active: null }));
    mockService.bonusPeriod.update((s) => ({ ...s, active: null }));
    const content = create().nativeElement.textContent;
    expect(content).toContain('—');
  });

  it('shows the bar chart empty state when there are no top projects and no active PI', () => {
    mockService.pi.update((s) => ({ ...s, topProjects: [], active: null }));
    expect(create().nativeElement.textContent).toContain('No PI period available.');
  });

  it('shows the bar chart empty state scoped to the active PI when there is one', () => {
    mockService.pi.update((s) => ({
      ...s,
      topProjects: [],
      active: { id: 'pi-2', code: 'PI-26.1' },
    }));
    expect(create().nativeElement.textContent).toContain(
      'No project scores available for the current PI period.',
    );
  });

  it('includes the active PI code in the bar chart title', () => {
    mockService.pi.update((s) => ({ ...s, active: { id: 'pi-2', code: 'PI-26.1' } }));
    expect(create().nativeElement.textContent).toContain('Top 6 Performing Projects (PI-26.1)');
  });

  it('shows the pie chart empty state when there are no project type slices', () => {
    mockService.bonusPeriod.update((s) => ({ ...s, projectTypeSlices: [] }));
    expect(create().nativeElement.textContent).toContain('No project data available');
  });

  it('renders the PI table by default when recent PIs exist', () => {
    mockService.pi.update((s) => ({ ...s, recentPis: [makePiRow()] }));
    expect(create().nativeElement.querySelector('auts-table')).toBeTruthy();
  });

  describe('tableStatusConfig', () => {
    it('maps ONGOING to "Ongoing" for the PI table', () => {
      const comp = create().componentInstance;
      expect(comp['tableStatusConfig']().value(makePiRow({ status: 'ONGOING' }))).toBe('Ongoing');
    });

    it('maps UPCOMING to "Upcoming" for the PI table', () => {
      const comp = create().componentInstance;
      expect(comp['tableStatusConfig']().value(makePiRow({ status: 'UPCOMING' }))).toBe('Upcoming');
    });

    it('falls back to raw status for unknown values', () => {
      const comp = create().componentInstance;
      expect(comp['tableStatusConfig']().value(makePiRow({ status: 'CUSTOM' }))).toBe('CUSTOM');
    });

    it('switches to the Bonus Period status config when the mode changes', () => {
      const comp = create().componentInstance;
      comp['setTableMode']('bonus-period');
      expect(comp['tableStatusConfig']().value(makeBonusPeriod({ status: 'ACTIVE' }))).toBe(
        'Active',
      );
    });
  });

  describe('columns config', () => {
    type CellCol = { header: string; cell: (item: DashboardPiRow) => string };

    it('Name column returns the PI code', () => {
      const nameCol = create().componentInstance['columns'].find(
        (c) => c.header === 'Name',
      ) as CellCol;
      expect(nameCol.cell(makePiRow({ code: 'PI-25.3' }))).toBe('PI-25.3');
    });

    it('Date Created column formats the createdAt date', () => {
      const dateCol = create().componentInstance['columns'].find(
        (c) => c.header === 'Date Created',
      ) as CellCol;
      expect(dateCol.cell(makePiRow({ createdAt: '2025-01-15' }))).toBeTruthy();
    });
  });

  describe('bonusPeriodOptions', () => {
    it('prepends a placeholder and formats the Bonus Period month range', () => {
      mockService.bonusPeriod.update((s) => ({
        ...s,
        allBonusPeriods: [
          makeBonusPeriod({
            id: 'bp-2',
            code: 'BP-26.2',
            startDate: '2026-01-01',
            endDate: '2026-03-31',
          }),
        ],
      }));
      const opts = create().componentInstance['bonusPeriodOptions']();
      expect(opts[0]).toEqual({ value: '', label: 'Filter by BP' });
      expect(opts[1].label).toBe('BP-26.2 (Jan-Mar)');
    });

    it('formats a single month when start and end fall in the same month', () => {
      mockService.bonusPeriod.update((s) => ({
        ...s,
        allBonusPeriods: [
          makeBonusPeriod({
            id: 'bp-3',
            code: 'BP-26.3',
            startDate: '2026-06-01',
            endDate: '2026-06-30',
          }),
        ],
      }));
      const opts = create().componentInstance['bonusPeriodOptions']();
      expect(opts[1].label).toBe('BP-26.3 (Jun-Jun)');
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
      expect(instance['selectedOverviewBonusPeriod']()).toBe('bp-9');
    });

    it('falls back to the first Bonus Period when there is no just-ended one', () => {
      mockService.bonusPeriod.update((s) => ({
        ...s,
        active: null,
        allBonusPeriods: [makeBonusPeriod({ id: 'bp-1' })],
      }));
      const instance = create().componentInstance;
      expect(instance['selectedOverviewBonusPeriod']()).toBe('bp-1');
    });
  });

  describe('selectedBonusPeriodCode', () => {
    it('resolves the code of the currently selected Bonus Period', () => {
      mockService.bonusPeriod.update((s) => ({
        ...s,
        allBonusPeriods: [makeBonusPeriod({ id: 'bp-1', code: 'BP-26.1' })],
      }));
      const instance = create().componentInstance;
      expect(instance['selectedBonusPeriodCode']()).toBe('BP-26.1');
    });
  });

  describe('barData / pieData / barOptions', () => {
    it('barData returns a single dataset with bar colors', () => {
      mockService.pi.update((s) => ({ ...s, topProjects: [{ name: 'Alpha', score: 80 }] }));
      const data = create().componentInstance['barData']();
      expect(data.datasets).toHaveLength(1);
      expect(data.datasets[0].data).toEqual([80]);
      expect(data.labels).toEqual(['Alpha']);
    });

    it('barOptions returns options with empty annotations', () => {
      mockService.pi.update((s) => ({ ...s, topProjects: [{ name: 'Alpha', score: 80 }] }));
      const options = create().componentInstance['barOptions']();
      expect(options).toBeDefined();
      const annotations = options.plugins?.annotation?.annotations as Record<string, unknown>;
      expect(annotations).toEqual({});
    });

    it('pieData builds datasets from the store pieSeries and pieColors', () => {
      mockService.bonusPeriod.update((s) => ({
        ...s,
        projectTypeSlices: [{ label: 'Client Billable', count: 2, percentage: 100 }],
      }));
      const data = create().componentInstance['pieData']();
      expect(data.datasets[0].data).toEqual([100]);
      expect(data.labels).toEqual(['Client Billable']);
    });

    it('pieOptions returns a valid options object', () => {
      expect(create().componentInstance['pieOptions']()).toBeDefined();
    });

    it('pieSingleCategory returns the sole category when it spans the full circle', () => {
      mockService.bonusPeriod.update((s) => ({
        ...s,
        projectTypeSlices: [{ label: 'Client Billable', count: 2, percentage: 100 }],
      }));
      const result = create().componentInstance['pieSingleCategory']();
      expect(result).toEqual({ label: 'Client Billable', value: 100 });
    });

    it('pieSingleCategory returns null when multiple categories are present', () => {
      mockService.bonusPeriod.update((s) => ({
        ...s,
        projectTypeSlices: [
          { label: 'Client Billable', count: 1, percentage: 50 },
          { label: 'Internal Approved', count: 1, percentage: 50 },
        ],
      }));
      const result = create().componentInstance['pieSingleCategory']();
      expect(result).toBeNull();
    });

    it('pieSingleCategory returns null when there is no data', () => {
      mockService.bonusPeriod.update((s) => ({ ...s, projectTypeSlices: [] }));
      const result = create().componentInstance['pieSingleCategory']();
      expect(result).toBeNull();
    });

    it('onPieTooltip anchors just past the centered label for a single full-circle category', () => {
      mockService.bonusPeriod.update((s) => ({
        ...s,
        projectTypeSlices: [{ label: 'Client Billable', count: 2, percentage: 100 }],
      }));
      const instance = create().componentInstance;
      const chart = {
        canvas: { getBoundingClientRect: () => ({ top: 10, left: 20 }), width: 200 },
      } as unknown as Chart;
      const tooltip = {
        opacity: 1,
        caretX: 5,
        caretY: 5,
        dataPoints: [
          { label: 'Client Billable', parsed: 100, element: { x: 100, y: 80, outerRadius: 90 } },
        ],
      } as unknown as TooltipModel<'pie'>;
      instance['onPieTooltip'](chart, tooltip);
      const state = instance['pieTooltipState']();
      expect(state).toEqual({
        visible: true,
        name: 'Client Billable',
        value: 100,
        top: 90,
        left: 130,
      });
      expect(instance['pieTooltipPosition']()).toBe('right');
    });

    it('onPieTooltip nudges past the in-slice label for a multi-category pie', () => {
      mockService.bonusPeriod.update((s) => ({
        ...s,
        projectTypeSlices: [
          { label: 'Client Billable', count: 1, percentage: 50 },
          { label: 'Internal Approved', count: 1, percentage: 50 },
        ],
      }));
      const instance = create().componentInstance;
      const chart = {
        canvas: { getBoundingClientRect: () => ({ top: 10, left: 20 }), width: 200 },
      } as unknown as Chart;
      const tooltip = {
        opacity: 1,
        caretX: 190,
        caretY: 100,
        dataPoints: [
          { label: 'Client Billable', parsed: 50, element: { x: 100, y: 100, outerRadius: 90 } },
        ],
      } as unknown as TooltipModel<'pie'>;
      instance['onPieTooltip'](chart, tooltip);
      const state = instance['pieTooltipState']();
      expect(state).toEqual({
        visible: true,
        name: 'Client Billable',
        value: 50,
        top: 110,
        left: 220,
      });
      expect(instance['pieTooltipPosition']()).toBe('right');
    });
  });

  describe('onWindowScroll', () => {
    it('hides the bar and pie tooltips when visible', () => {
      const fixture = create();
      const instance = fixture.componentInstance;
      instance['barTooltipState'].set({ visible: true, name: 'Alpha', value: 1, top: 1, left: 1 });
      instance['pieTooltipState'].set({ visible: true, name: 'Beta', value: 2, top: 2, left: 2 });

      instance['onWindowScroll']();

      expect(instance['barTooltipState']().visible).toBe(false);
      expect(instance['pieTooltipState']().visible).toBe(false);
    });

    it('is a no-op when tooltips are already hidden', () => {
      const fixture = create();
      const instance = fixture.componentInstance;
      const bar = instance['barTooltipState']();
      const pie = instance['pieTooltipState']();

      instance['onWindowScroll']();

      expect(instance['barTooltipState']()).toBe(bar);
      expect(instance['pieTooltipState']()).toBe(pie);
    });
  });

  describe('navigateToPi', () => {
    it('navigates to /pi', () => {
      const fixture = create();
      const spy = vi
        .spyOn(fixture.componentInstance['_router'], 'navigate')
        .mockResolvedValue(true);
      fixture.componentInstance['navigateToPi']();
      expect(spy).toHaveBeenCalledWith(['/pi']);
    });
  });

  describe('navigateToPiDetail', () => {
    it('navigates to /pi/:id', () => {
      const fixture = create();
      const spy = vi
        .spyOn(fixture.componentInstance['_router'], 'navigate')
        .mockResolvedValue(true);
      fixture.componentInstance['navigateToPiDetail'](makePiRow({ id: 'pi-999' }));
      expect(spy).toHaveBeenCalledWith(['/pi', 'pi-999']);
    });
  });

  describe('navigateToBonusPeriods', () => {
    it('navigates to /utilization-period', () => {
      const fixture = create();
      const spy = vi
        .spyOn(fixture.componentInstance['_router'], 'navigate')
        .mockResolvedValue(true);
      fixture.componentInstance['navigateToBonusPeriods']();
      expect(spy).toHaveBeenCalledWith(['/utilization-period']);
    });
  });

  describe('navigateToBonusPeriodDetail', () => {
    it('navigates to /utilization-period/:id', () => {
      const fixture = create();
      const spy = vi
        .spyOn(fixture.componentInstance['_router'], 'navigate')
        .mockResolvedValue(true);
      fixture.componentInstance['navigateToBonusPeriodDetail'](makeBonusPeriod({ id: 'bp-999' }));
      expect(spy).toHaveBeenCalledWith(['/utilization-period', 'bp-999']);
    });
  });

  describe('canViewBonusPeriodData restrictions (Delivery Coach)', () => {
    beforeEach(() => {
      mockUserService.role.mockReturnValue(UserRole.DeliveryCoach);
    });

    it('shows the "Filter by PI" dropdown instead of "Filter by BP"', () => {
      const el: HTMLElement = create().nativeElement;
      expect(el.querySelector('auts-dropdown-filter')).toBeTruthy();
      expect(el.textContent).toContain('Filter by PI');
      expect(el.textContent).not.toContain('Filter by BP');
    });

    it('defaults the PI filter to the active PI and loads its top projects', () => {
      const instance = create().componentInstance;
      expect(instance['selectedOverviewPi']()).toBe('pi-1');
      expect(mockService.fetchTopProjectsForPi).toHaveBeenCalledWith('pi-1');
    });

    it('hides the JUST ENDED BONUS PERIOD stat card and renders only 3', () => {
      const el: HTMLElement = create().nativeElement;
      expect(el.textContent).not.toContain('JUST ENDED BONUS PERIOD');
      expect(el.querySelectorAll('.shadow-card').length).toBe(3);
    });

    it('hides the BP Composition pie chart', () => {
      const el: HTMLElement = create().nativeElement;
      expect(el.textContent).not.toContain('BP Composition');
      expect(el.querySelector('canvas[baseChart]')).toBeNull();
      expect(el.textContent).not.toContain('Share of total Bonus Period');
    });

    it('hides the PI / Bonus Period toggle', () => {
      const fixture = create();
      expect(fixture.componentInstance['tableModes']()).toHaveLength(1);
      expect(fixture.nativeElement.textContent).not.toContain('Bonus Period');
    });

    it('does not call loadBonusComposition', () => {
      const instance = create().componentInstance;
      expect(mockService.fetchOverviewByBonusPeriod).not.toHaveBeenCalled();
      expect(instance['selectedOverviewPi']()).toBe('pi-1');
    });

    it('always stays on the PI table', () => {
      const instance = create().componentInstance;
      expect(instance['overviewTableMode']()).toBe('pi');
    });
  });

  describe('canViewBonusPeriodData for Admin', () => {
    it('shows the "Filter by BP" dropdown and BP stat card', () => {
      const el: HTMLElement = create().nativeElement;
      expect(el.querySelector('auts-dropdown-filter')).toBeTruthy();
      expect(el.textContent).toContain('JUST ENDED BONUS PERIOD');
    });
  });

  describe('setTableMode / table toggle', () => {
    it('defaults to the PI table', () => {
      const instance = create().componentInstance;
      expect(instance['overviewTableMode']()).toBe('pi');
    });

    it('switches to the Bonus Period table', () => {
      mockService.bonusPeriod.update((s) => ({ ...s, allBonusPeriods: [makeBonusPeriod()] }));
      const fixture = create();
      fixture.componentInstance['setTableMode']('bonus-period');
      fixture.detectChanges();
      expect(fixture.componentInstance['overviewTableMode']()).toBe('bonus-period');
      expect(fixture.nativeElement.textContent).toContain('Bonus Periods');
    });
  });
});
