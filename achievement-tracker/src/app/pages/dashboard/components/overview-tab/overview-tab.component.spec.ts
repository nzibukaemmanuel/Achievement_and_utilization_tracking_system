import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { OverviewTabComponent } from './overview-tab.component';
import { DashboardStore } from '@store/dashboard.store';
import { DashboardService } from '@core/services/dashboard/dashboard.service';
import { ThemeService } from '@core/services/theme/theme.service';
import type {
  DashboardPiRow,
  DashboardPiItem,
  TopProject,
  ProjectTypeSlice,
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
    justEndedPiCode: ReturnType<typeof signal<string | null>>;
    totalProjects: ReturnType<typeof signal<number>>;
    totalInactivePis: ReturnType<typeof signal<number>>;
    totalConfigurations: ReturnType<typeof signal<number>>;
    recentPis: ReturnType<typeof signal<DashboardPiRow[]>>;
    topProjects: ReturnType<typeof signal<TopProject[]>>;
    projectTypeSlices: ReturnType<typeof signal<ProjectTypeSlice[]>>;
    allPiPeriods: ReturnType<typeof signal<DashboardPiItem[]>>;
    workforceTrend: ReturnType<typeof signal<null>>;
    allocationLoading: ReturnType<typeof signal<boolean>>;
    bonusWorkforceTrend: ReturnType<typeof signal<null>>;
    bonusExpenditureReport: ReturnType<typeof signal<null>>;
    bonusCountryReports: ReturnType<typeof signal<{ country: string; grandTotal: number }[]>>;
    bonusExpenditureLoading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    fetchOverviewByPi: ReturnType<typeof vi.fn>;
    fetchWorkforceTrend: ReturnType<typeof vi.fn>;
    fetchBonusExpenditure: ReturnType<typeof vi.fn>;
    fetchTopProjectsForPi: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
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
      workforceTrend: signal(null),
      allocationLoading: signal(false),
      bonusWorkforceTrend: signal(null),
      bonusExpenditureReport: signal(null),
      bonusCountryReports: signal([]),
      bonusExpenditureLoading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      fetchOverviewByPi: vi.fn().mockResolvedValue(undefined),
      fetchWorkforceTrend: vi.fn().mockResolvedValue(undefined),
      fetchBonusExpenditure: vi.fn().mockResolvedValue(undefined),
      fetchTopProjectsForPi: vi.fn().mockResolvedValue(undefined),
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
        DashboardStore,
      ],
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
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
    mockService.justEndedPiCode.set('PI-26.1');
    mockService.totalProjects.set(42);
    mockService.totalConfigurations.set(7);
    mockService.totalInactivePis.set(12);
    const el: HTMLElement = create().nativeElement;
    expect(el.textContent).toContain('PI-26.1');
    expect(el.textContent).toContain('42');
    expect(el.textContent).toContain('7');
    expect(el.textContent).toContain('12');
  });

  it('shows the "—" placeholder when there is no active PI', () => {
    mockService.justEndedPiCode.set(null);
    expect(create().nativeElement.textContent).toContain('—');
  });

  it('shows the bar chart empty state when there are no top projects and no PI period selected', () => {
    mockService.topProjects.set([]);
    expect(create().nativeElement.textContent).toContain('No PI period available.');
  });

  it('shows the pie chart empty state when there are no project type slices', () => {
    mockService.projectTypeSlices.set([]);
    expect(create().nativeElement.textContent).toContain('No project data available');
  });

  it('renders the PI table when recent PIs exist', () => {
    mockService.recentPis.set([makePiRow()]);
    expect(create().nativeElement.querySelector('auts-table')).toBeTruthy();
  });

  describe('statusConfig', () => {
    it('maps ONGOING to "Ongoing"', () => {
      const comp = create().componentInstance;
      expect(comp['statusConfig'].value(makePiRow({ status: 'ONGOING' }))).toBe('Ongoing');
    });

    it('maps UPCOMING to "Upcoming"', () => {
      const comp = create().componentInstance;
      expect(comp['statusConfig'].value(makePiRow({ status: 'UPCOMING' }))).toBe('Upcoming');
    });

    it('falls back to raw status for unknown values', () => {
      const comp = create().componentInstance;
      expect(comp['statusConfig'].value(makePiRow({ status: 'CUSTOM' }))).toBe('CUSTOM');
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
      const opts = create().componentInstance['piPeriodOptions']();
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
      const opts = create().componentInstance['piPeriodOptions']();
      expect(opts[1].label).toBe('PI-26.2 (Jun)');
    });
  });

  describe('barData / pieData / barOptions', () => {
    it('barData returns a single dataset with bar colors', () => {
      mockService.topProjects.set([{ name: 'Alpha', score: 80 }]);
      const data = create().componentInstance['barData']();
      expect(data.datasets).toHaveLength(1);
      expect(data.datasets[0].data).toEqual([80]);
      expect(data.labels).toEqual(['Alpha']);
    });

    it('barOptions returns options with empty annotations', () => {
      mockService.topProjects.set([{ name: 'Alpha', score: 80 }]);
      const options = create().componentInstance['barOptions']();
      expect(options).toBeDefined();
      const annotations = options.plugins?.annotation?.annotations as Record<string, unknown>;
      expect(annotations).toEqual({});
    });

    it('pieData builds datasets from the store pieSeries and pieColors', () => {
      mockService.projectTypeSlices.set([{ label: 'Client Billable', count: 2, percentage: 100 }]);
      const data = create().componentInstance['pieData']();
      expect(data.datasets[0].data).toEqual([100]);
      expect(data.labels).toEqual(['Client Billable']);
    });

    it('pieOptions returns a valid options object', () => {
      expect(create().componentInstance['pieOptions']()).toBeDefined();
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
});
