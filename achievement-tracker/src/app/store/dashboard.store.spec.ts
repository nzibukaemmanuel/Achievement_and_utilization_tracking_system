import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { DashboardStore } from './dashboard.store';
import { DashboardService } from '@core/services/dashboard/dashboard.service';
import type {
  DashboardPiRow,
  DashboardPiItem,
  TopProject,
  ProjectTypeSlice,
  WorkforceTrendData,
} from '@core/types/dashboard.types';

const makePiRow = (overrides: Partial<DashboardPiRow> = {}): DashboardPiRow => ({
  id: '1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  createdAt: '2025-01-01',
  status: 'ACTIVE',
  ...overrides,
});

describe('DashboardStore', () => {
  let mockService: {
    loading: ReturnType<typeof signal<boolean>>;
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
    load: ReturnType<typeof vi.fn>;
    fetchWorkforceTrend: ReturnType<typeof vi.fn>;
  };

  const create = () => {
    TestBed.configureTestingModule({
      providers: [DashboardStore, { provide: DashboardService, useValue: mockService }],
    });
    return TestBed.inject(DashboardStore);
  };

  beforeEach(() => {
    mockService = {
      loading: signal(false),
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
      load: vi.fn().mockResolvedValue(undefined),
      fetchWorkforceTrend: vi.fn().mockResolvedValue(undefined),
    };
  });

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('calls service.load() on init', () => {
    create();
    expect(mockService.load).toHaveBeenCalledTimes(1);
  });

  describe('summary selectors', () => {
    it('exposes loading from the service', () => {
      mockService.loading.set(true);
      const store = create();
      expect(store.loading()).toBe(true);
    });

    it('builds the four stat cards, formatting numbers as strings', () => {
      const store = create();
      expect(store.statCards()).toEqual([
        { label: 'JUST ENDED PI', value: 'PI-25.1' },
        { label: 'TOTAL PROJECTS', value: '10' },
        { label: 'TOTAL CONFIGURATIONS', value: '5' },
        { label: 'TOTAL INACTIVE PIs', value: '3' },
      ]);
    });

    it('falls back to a dash when there is no active PI', () => {
      mockService.justEndedPiCode.set(null);
      const store = create();
      expect(store.statCards()[0].value).toBe('—');
    });

    it('re-exposes justEndedPiCode and allPiPeriods', () => {
      const periods = [{ id: 'p1' } as DashboardPiItem];
      mockService.allPiPeriods.set(periods);
      const store = create();
      expect(store.justEndedPiCode()).toBe('PI-25.1');
      expect(store.allPiPeriods()).toBe(periods);
    });
  });

  describe('bar chart selectors', () => {
    beforeEach(() => {
      mockService.topProjects.set([
        { name: 'Alpha', score: 90 },
        { name: 'Beta', score: 70 },
      ]);
    });

    it('maps top projects into a single score series', () => {
      const store = create();
      expect(store.barSeries()).toEqual([{ name: 'Score', data: [90, 70] }]);
    });

    it('uses project names as bar categories', () => {
      const store = create();
      expect(store.barCategories()).toEqual(['Alpha', 'Beta']);
    });

    it('slices the colour palette to the number of projects', () => {
      const store = create();
      expect(store.barColors()).toHaveLength(2);
    });

    it('returns the full palette when there are no projects', () => {
      mockService.topProjects.set([]);
      const store = create();
      expect(store.barColors().length).toBeGreaterThan(0);
    });

    it('builds legend items pairing each project with a colour', () => {
      const store = create();
      const legend = store.barLegendItems();
      expect(legend).toHaveLength(2);
      expect(legend[0].name).toBe('Alpha');
      expect(typeof legend[0].color).toBe('string');
    });
  });

  describe('pie chart selectors', () => {
    beforeEach(() => {
      mockService.projectTypeSlices.set([
        { label: 'Client Billable', count: 4, percentage: 50 },
        { label: 'Internal Approved', count: 4, percentage: 50 },
      ]);
    });

    it('maps slices to a percentage series', () => {
      const store = create();
      expect(store.pieSeries()).toEqual([50, 50]);
    });

    it('maps slices to labels', () => {
      const store = create();
      expect(store.pieLabels()).toEqual(['Client Billable', 'Internal Approved']);
    });

    it('assigns one colour per slice', () => {
      const store = create();
      expect(store.pieColors()).toHaveLength(2);
    });
  });

  describe('allocation selectors', () => {
    const trend: WorkforceTrendData = {
      piPeriodId: 'pi-1',
      piTotalHeadcount: 42,
      avgPerMonth: 14,
      largestGroup: 'Associate',
      monthlyTotals: [],
      rows: [],
    };

    it('shows dashes in allocation stat cards when no trend is loaded', () => {
      const store = create();
      const cards = store.allocationStatCards();
      expect(cards.map((c) => c.value)).toEqual(['—', '—', '—']);
    });

    it('shows TOTAL FTE label and correct values when trend is loaded', () => {
      mockService.workforceTrend.set(trend);
      const store = create();
      const cards = store.allocationStatCards();
      expect(cards[1].label).toBe('TOTAL FTE');
      expect(cards[0].value).toBe('42');
      expect(cards[2].value).toBe('Associate');
    });

    it('TOTAL FTE label does not change in team mode', () => {
      mockService.workforceTrend.set(trend);
      const store = create();
      store.setAllocationViewMode('team');
      expect(store.allocationStatCards()[1].label).toBe('TOTAL FTE');
    });

    it('re-exposes allocationLoading and workforceTrend', () => {
      mockService.allocationLoading.set(true);
      mockService.workforceTrend.set(trend);
      const store = create();
      expect(store.allocationLoading()).toBe(true);
      expect(store.workforceTrend()).toBe(trend);
    });
  });

  describe('recentPis / piStatusLabels', () => {
    it('re-exposes recent PIs from the service', () => {
      const rows = [makePiRow()];
      mockService.recentPis.set(rows);
      const store = create();
      expect(store.recentPis()).toBe(rows);
    });

    it('exposes the PI status label map', () => {
      const store = create();
      expect(store.piStatusLabels()['ONGOING']).toBe('Ongoing');
    });
  });

  describe('menu methods', () => {
    it('toggleMenu opens then closes the same id', () => {
      const store = create();
      store.toggleMenu('row-1');
      expect(store.openMenuId()).toBe('row-1');
      store.toggleMenu('row-1');
      expect(store.openMenuId()).toBeNull();
    });

    it('toggleMenu switches to a different id', () => {
      const store = create();
      store.toggleMenu('row-1');
      store.toggleMenu('row-2');
      expect(store.openMenuId()).toBe('row-2');
    });

    it('closeMenu clears the open id', () => {
      const store = create();
      store.toggleMenu('row-1');
      store.closeMenu();
      expect(store.openMenuId()).toBeNull();
    });
  });

  describe('tab + view mode methods', () => {
    it('setTab updates the active tab', () => {
      const store = create();
      store.setTab('allocation-trends');
      expect(store.activeTab()).toBe('allocation-trends');
    });

    it('setAllocationViewMode updates the view mode', () => {
      const store = create();
      store.setAllocationViewMode('team');
      expect(store.allocationViewMode()).toBe('team');
    });
  });

  describe('loadWorkforceTrend', () => {
    it('delegates to the service with the given arguments', () => {
      const store = create();
      store.loadWorkforceTrend('pi-1', 'GH', 'Engineering');
      expect(mockService.fetchWorkforceTrend).toHaveBeenCalledWith('pi-1', 'GH', 'Engineering');
    });
  });
});
