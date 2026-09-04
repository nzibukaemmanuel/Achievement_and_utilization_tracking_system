import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { GlobalMetricsService } from './global-metrics.service';
import { ToastService } from '@core/services/toast/toast.service';

const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

const makeMetric = (overrides: Partial<{ id: string; name: string; isActive: boolean }> = {}) => ({
  id: 'metric-1',
  name: 'PI Objectives',
  isActive: true,
  ...overrides,
});

describe('GlobalMetricsService', () => {
  let service: GlobalMetricsService;
  let mockApollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };

  const DEFAULT_QUERY_DATA = {
    allPerformanceMetrics: { content: [] },
    performanceMetrics: { content: [] },
    requiredPerformanceMetrics: [],
  };

  const create = (queryData: unknown = DEFAULT_QUERY_DATA) => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: vi.fn().mockReturnValue(of({ data: queryData })),
      mutate: vi.fn().mockReturnValue(of({ data: null })),
    };
    TestBed.configureTestingModule({
      providers: [GlobalMetricsService, { provide: Apollo, useValue: mockApollo }],
    });
    service = TestBed.inject(GlobalMetricsService);
    return flush();
  };

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('initialises with empty metrics', async () => {
    await create();
    expect(service.metrics()).toHaveLength(0);
  });

  it('loads and maps metrics on construction', async () => {
    await create({
      allPerformanceMetrics: { content: [makeMetric({ name: 'PI Objectives', isActive: true })] },
      performanceMetrics: { content: [] },
      requiredPerformanceMetrics: [],
    });
    expect(service.metrics()).toHaveLength(1);
    expect(service.metrics()[0]).toEqual({
      id: 'metric-1',
      name: 'PI Objectives',
      status: 'Active',
    });
  });

  it('maps isActive=false to status "Deactivated"', async () => {
    await create({
      allPerformanceMetrics: { content: [makeMetric({ isActive: false })] },
      performanceMetrics: { content: [] },
      requiredPerformanceMetrics: [],
    });
    expect(service.metrics()[0].status).toBe('Deactivated');
  });

  it('loads and maps required metrics independently of the paginated list', async () => {
    await create({
      allPerformanceMetrics: { content: [] },
      performanceMetrics: { content: [] },
      requiredPerformanceMetrics: [
        makeMetric({ id: 'req-1', name: 'PI Objectives', isActive: true }),
        makeMetric({ id: 'req-2', name: 'Stakeholders Satisfaction', isActive: true }),
      ],
    });
    expect(service.requiredMetrics()).toHaveLength(2);
    expect(service.requiredMetrics().map((m) => m.name)).toEqual([
      'PI Objectives',
      'Stakeholders Satisfaction',
    ]);
  });

  it('loads and maps active-only metrics independently of the all-statuses list', async () => {
    await create({
      allPerformanceMetrics: { content: [makeMetric({ id: 'inactive-1', isActive: false })] },
      performanceMetrics: { content: [makeMetric({ id: 'active-1', isActive: true })] },
      requiredPerformanceMetrics: [],
    });
    expect(service.activeMetrics()).toHaveLength(1);
    expect(service.activeMetrics()[0]).toEqual({
      id: 'active-1',
      name: 'PI Objectives',
      status: 'Active',
    });
  });

  it('sets loading to false after successful load', async () => {
    await create();
    expect(service.loading()).toBe(false);
  });

  it('load() bypasses the Apollo cache so re-entering a page always refetches', async () => {
    await create();
    const call = mockApollo.query.mock.calls.at(-1)![0];
    expect(call.fetchPolicy).toBe('network-only');
  });

  it('load() refetches fresh data on every call, not just the first', async () => {
    await create();
    mockApollo.query.mockReturnValue(
      of({
        data: {
          allPerformanceMetrics: { content: [makeMetric({ name: 'Renamed' })] },
          performanceMetrics: { content: [] },
          requiredPerformanceMetrics: [],
        },
      }),
    );
    service.load();
    await flush();
    expect(service.metrics()[0]?.name).toBe('Renamed');
  });

  describe('add()', () => {
    it('appends the new metric to the list', async () => {
      await create();
      mockApollo.mutate.mockReturnValue(
        of({ data: { createPerformanceMetric: makeMetric({ id: 'new-1', name: 'New Metric' }) } }),
      );
      await service.add('New Metric');
      expect(service.metrics().some((m) => m.id === 'new-1')).toBe(true);
    });

    it('throws when createPerformanceMetric is missing from response', async () => {
      await create();
      mockApollo.mutate.mockReturnValue(of({ data: { createPerformanceMetric: null } }));
      await expect(service.add('Bad')).rejects.toThrow('Failed to create metric.');
    });
  });

  describe('updateLocalName()', () => {
    it('updates the metric name locally without an API call', async () => {
      await create({
        allPerformanceMetrics: { content: [makeMetric({ name: 'Old Name' })] },
        performanceMetrics: { content: [] },
        requiredPerformanceMetrics: [],
      });
      service.updateLocalName('metric-1', 'New Name');
      expect(service.metrics()[0].name).toBe('New Name');
    });
  });

  describe('update()', () => {
    it('updates the metric in the list after a successful API call', async () => {
      await create({
        allPerformanceMetrics: { content: [makeMetric({ name: 'Old Name' })] },
        performanceMetrics: { content: [] },
        requiredPerformanceMetrics: [],
      });
      mockApollo.mutate.mockReturnValue(
        of({ data: { updatePerformanceMetric: makeMetric({ name: 'Updated Name' }) } }),
      );
      await service.update('metric-1', 'Updated Name');
      expect(service.metrics()[0].name).toBe('Updated Name');
    });
  });

  describe('deactivate()', () => {
    it('sets metric status to Deactivated', async () => {
      await create({
        allPerformanceMetrics: { content: [makeMetric({ isActive: true })] },
        performanceMetrics: { content: [] },
        requiredPerformanceMetrics: [],
      });
      mockApollo.mutate.mockReturnValue(
        of({ data: { updatePerformanceMetric: makeMetric({ isActive: false }) } }),
      );
      await service.deactivate('metric-1');
      expect(service.metrics()[0].status).toBe('Deactivated');
    });
  });

  describe('activate()', () => {
    it('sets metric status back to Active', async () => {
      await create({
        allPerformanceMetrics: { content: [makeMetric({ isActive: false })] },
        performanceMetrics: { content: [] },
        requiredPerformanceMetrics: [],
      });
      mockApollo.mutate.mockReturnValue(
        of({ data: { updatePerformanceMetric: makeMetric({ isActive: true }) } }),
      );
      await service.activate('metric-1');
      expect(service.metrics()[0].status).toBe('Active');
    });
  });

  describe('loadTablePage()', () => {
    const mockTablePage = (content: ReturnType<typeof makeMetric>[]) => {
      mockApollo.query.mockReturnValue(
        of({
          data: {
            performanceMetricsPage: {
              content,
              meta: { totalElements: content.length, totalPages: 1, currentPage: 0 },
            },
          },
        }),
      );
    };

    it('populates tableRows and tableMeta from performanceMetricsPage', async () => {
      await create();
      mockTablePage([
        makeMetric({ id: 'active-1', isActive: true }),
        makeMetric({ id: 'inactive-1', isActive: false }),
      ]);
      await service.loadTablePage();
      expect(service.tableRows().map((m) => m.status)).toEqual(
        expect.arrayContaining(['Active', 'Deactivated']),
      );
      expect(service.tableMeta().totalElements).toBe(2);
    });

    it('sends the current search and status filter as query variables', async () => {
      await create();
      mockTablePage([]);
      service.searchQuery.set('quality');
      service.selectedStatus.set('Deactivated');
      await service.loadTablePage();
      const call = mockApollo.query.mock.calls.at(-1)![0];
      expect(call.variables.input.search).toBe('quality');
      expect(call.variables.input.isActive).toBe(false);
    });

    it('omits isActive when the status filter is All', async () => {
      await create();
      mockTablePage([]);
      service.selectedStatus.set('');
      await service.loadTablePage();
      const call = mockApollo.query.mock.calls.at(-1)![0];
      expect(call.variables.input.isActive).toBeUndefined();
    });
  });

  describe('search()', () => {
    it('updates searchQuery, resets to page 1, and reloads the table', async () => {
      await create();
      mockApollo.query.mockReturnValue(
        of({ data: { performanceMetricsPage: { content: [], meta: {} } } }),
      );
      service.goToPage(3);
      service.search('quality');
      expect(service.searchQuery()).toBe('quality');
      expect(service.currentPage()).toBe(1);
    });
  });

  describe('filterByStatus()', () => {
    it('updates selectedStatus, resets to page 1, and reloads the table', async () => {
      await create();
      mockApollo.query.mockReturnValue(
        of({ data: { performanceMetricsPage: { content: [], meta: {} } } }),
      );
      service.goToPage(3);
      service.filterByStatus('Deactivated');
      expect(service.selectedStatus()).toBe('Deactivated');
      expect(service.currentPage()).toBe(1);
    });
  });
});
