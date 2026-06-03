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
  let mockToast: { error: ReturnType<typeof vi.fn>; success: ReturnType<typeof vi.fn> };

  const DEFAULT_QUERY_DATA = { allPerformanceMetrics: { content: [] } };

  const create = (queryData: unknown = DEFAULT_QUERY_DATA) => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: vi.fn().mockReturnValue(of({ data: queryData })),
      mutate: vi.fn().mockReturnValue(of({ data: null })),
    };
    mockToast = { error: vi.fn(), success: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        GlobalMetricsService,
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
      ],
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
    });
    expect(service.metrics()[0].status).toBe('Deactivated');
  });

  it('shows error toast when load fails', async () => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: vi.fn().mockReturnValue(throwError(() => new Error('network error'))),
      mutate: vi.fn(),
    };
    mockToast = { error: vi.fn(), success: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        GlobalMetricsService,
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    service = TestBed.inject(GlobalMetricsService);
    await flush();
    expect(mockToast.error).toHaveBeenCalledWith('Failed to load metrics.');
  });

  it('sets loading to false after successful load', async () => {
    await create();
    expect(service.loading()).toBe(false);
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
      });
      service.updateLocalName('metric-1', 'New Name');
      expect(service.metrics()[0].name).toBe('New Name');
    });
  });

  describe('update()', () => {
    it('updates the metric in the list after a successful API call', async () => {
      await create({
        allPerformanceMetrics: { content: [makeMetric({ name: 'Old Name' })] },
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
      });
      mockApollo.mutate.mockReturnValue(
        of({ data: { updatePerformanceMetric: makeMetric({ isActive: true }) } }),
      );
      await service.activate('metric-1');
      expect(service.metrics()[0].status).toBe('Active');
    });
  });
});
