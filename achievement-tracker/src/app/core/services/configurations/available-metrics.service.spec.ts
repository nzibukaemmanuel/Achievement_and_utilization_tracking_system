import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { AvailableMetricsService } from './available-metrics.service';

const makeGqlMetric = (id: string, name: string) => ({ id, name, isActive: true });

// Minimal BroadcastChannel stub that acts as a class
class FakeBroadcastChannel {
  public static instances: FakeBroadcastChannel[] = [];
  public onmessage: ((ev: MessageEvent) => void) | null = null;
  public readonly postMessage = vi.fn();
  public readonly close = vi.fn();

  constructor() {
    FakeBroadcastChannel.instances.push(this);
  }
}

describe('AvailableMetricsService', () => {
  let service: AvailableMetricsService;
  let mockApollo: { query: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    FakeBroadcastChannel.instances = [];
    vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel);
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  const setup = async (queryData: unknown = { allPerformanceMetrics: { content: [] } }) => {
    mockApollo = {
      query: vi.fn().mockReturnValue(of({ data: queryData })),
    };

    TestBed.configureTestingModule({
      providers: [AvailableMetricsService, { provide: Apollo, useValue: mockApollo }],
    });

    service = TestBed.inject(AvailableMetricsService);
    // Flush firstValueFrom promise chain
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  };

  describe('load()', () => {
    it('populates metrics from GraphQL response', async () => {
      await setup({
        allPerformanceMetrics: {
          content: [makeGqlMetric('m-1', 'Quality'), makeGqlMetric('m-2', 'Delivery')],
        },
      });

      expect(service.metrics()).toHaveLength(2);
      expect(service.metrics()[0]).toEqual({ id: 'm-1', name: 'Quality' });
      expect(service.metrics()[1]).toEqual({ id: 'm-2', name: 'Delivery' });
    });

    it('leaves metrics empty when data is null', async () => {
      await setup(null);
      expect(service.metrics()).toHaveLength(0);
    });

    it('silently keeps empty list when query fails', async () => {
      mockApollo = {
        query: vi.fn().mockReturnValue(throwError(() => new Error('network error'))),
      };

      TestBed.configureTestingModule({
        providers: [AvailableMetricsService, { provide: Apollo, useValue: mockApollo }],
      });
      service = TestBed.inject(AvailableMetricsService);
      // Error in firstValueFrom is caught internally (no re-throw in loadCurrentUser)
      // Just wait to ensure the catch block runs
      await new Promise<void>((resolve) => setTimeout(resolve, 10));

      expect(service.metrics()).toHaveLength(0);
    });

    it('initialises with empty metrics signal before query resolves', () => {
      mockApollo = {
        query: vi.fn().mockReturnValue(of({ data: { allPerformanceMetrics: { content: [] } } })),
      };

      TestBed.configureTestingModule({
        providers: [AvailableMetricsService, { provide: Apollo, useValue: mockApollo }],
      });
      service = TestBed.inject(AvailableMetricsService);

      // Signal is readonly — calling it should not throw
      expect(() => service.metrics()).not.toThrow();
    });

    it('only stores id and name from the GQL metric (not isActive)', async () => {
      await setup({
        allPerformanceMetrics: { content: [makeGqlMetric('m-1', 'Quality')] },
      });

      const metric = service.metrics()[0];
      expect(metric).toEqual({ id: 'm-1', name: 'Quality' });
      expect(Object.keys(metric ?? {})).not.toContain('isActive');
    });
  });

  describe('add()', () => {
    it('appends a metric to the metrics signal', async () => {
      await setup({ allPerformanceMetrics: { content: [] } });

      service.add({ id: 'new-m', name: 'Innovation' });

      expect(service.metrics()).toHaveLength(1);
      expect(service.metrics()[0]).toEqual({ id: 'new-m', name: 'Innovation' });
    });

    it('broadcasts the new metric via BroadcastChannel', async () => {
      await setup({ allPerformanceMetrics: { content: [] } });

      const channel = FakeBroadcastChannel.instances[0];
      service.add({ id: 'new-m', name: 'Innovation' });

      expect(channel?.postMessage).toHaveBeenCalledWith({ id: 'new-m', name: 'Innovation' });
    });
  });

  describe('BroadcastChannel message handler', () => {
    it('adds a metric received from another tab', async () => {
      await setup({ allPerformanceMetrics: { content: [] } });

      const channel = FakeBroadcastChannel.instances[0];
      const newMetric = { id: 'ext-m', name: 'Collaboration' };

      // Simulate a message arriving from another tab
      channel?.onmessage?.({ data: newMetric } as MessageEvent);

      expect(service.metrics()).toHaveLength(1);
      expect(service.metrics()[0]).toEqual(newMetric);
    });

    it('does not add a duplicate metric received via BroadcastChannel', async () => {
      await setup({
        allPerformanceMetrics: { content: [makeGqlMetric('m-1', 'Quality')] },
      });

      const channel = FakeBroadcastChannel.instances[0];

      // Same id already in the list
      channel?.onmessage?.({ data: { id: 'm-1', name: 'Quality' } } as MessageEvent);

      expect(service.metrics()).toHaveLength(1);
    });

    it('adds a new metric from another tab even when the list already has entries', async () => {
      await setup({
        allPerformanceMetrics: { content: [makeGqlMetric('m-1', 'Quality')] },
      });

      const channel = FakeBroadcastChannel.instances[0];
      channel?.onmessage?.({ data: { id: 'm-2', name: 'Delivery' } } as MessageEvent);

      expect(service.metrics()).toHaveLength(2);
    });
  });
});
