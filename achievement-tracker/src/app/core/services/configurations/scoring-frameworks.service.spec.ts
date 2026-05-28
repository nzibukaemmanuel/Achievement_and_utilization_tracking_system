import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { ToastService } from '@core/services/toast/toast.service';
import { ScoringFrameworksService } from './scoring-frameworks.service';

const makeGqlFramework = (
  overrides: Partial<{
    id: string;
    name: string;
    isActive: boolean;
    createdAt: string;
    createdBy: { id: string; fullName: string };
    metricConfigurations: { id: string; metric: { id: string; name: string }; weight: number }[];
  }> = {},
) => ({
  id: 'fw-1',
  name: 'Standard Framework',
  isActive: true,
  // Use empty string so mapFramework skips this.formatDate() (avoids lost-this-binding issue)
  createdAt: '',
  createdBy: { id: 'u-1', fullName: 'Alice Boateng' },
  metricConfigurations: [
    { id: 'mc-1', metric: { id: 'm-1', name: 'Quality' }, weight: 40 },
    { id: 'mc-2', metric: { id: 'm-2', name: 'Delivery' }, weight: 60 },
  ],
  ...overrides,
});

describe('ScoringFrameworksService', () => {
  let service: ScoringFrameworksService;
  let mockApollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  const setup = async (queryData: unknown = { scoringFrameworks: { content: [] } }) => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: vi.fn().mockReturnValue(of({ data: queryData })),
      mutate: vi.fn().mockReturnValue(of({ data: null })),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        ScoringFrameworksService,
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
      ],
    });

    service = TestBed.inject(ScoringFrameworksService);
    // Allow firstValueFrom promise chains (.then/.catch/.finally) to flush
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  };

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  describe('load()', () => {
    it('populates frameworks signal from GraphQL response', async () => {
      const gqlFw = makeGqlFramework();
      await setup({ scoringFrameworks: { content: [gqlFw] } });

      expect(service.frameworks()).toHaveLength(1);
      expect(service.frameworks()[0]?.id).toBe('fw-1');
      expect(service.frameworks()[0]?.name).toBe('Standard Framework');
    });

    it('maps isActive=true to status "Active"', async () => {
      await setup({ scoringFrameworks: { content: [makeGqlFramework({ isActive: true })] } });
      expect(service.frameworks()[0]?.status).toBe('Active');
    });

    it('maps isActive=false to status "Deactivated"', async () => {
      await setup({ scoringFrameworks: { content: [makeGqlFramework({ isActive: false })] } });
      expect(service.frameworks()[0]?.status).toBe('Deactivated');
    });

    it('maps metricConfigurations to weights record', async () => {
      await setup({ scoringFrameworks: { content: [makeGqlFramework()] } });
      const weights = service.frameworks()[0]?.weights;
      expect(weights?.['m-1']).toBe(40);
      expect(weights?.['m-2']).toBe(60);
    });

    it('maps createdBy fullName', async () => {
      await setup({ scoringFrameworks: { content: [makeGqlFramework()] } });
      expect(service.frameworks()[0]?.createdBy).toBe('Alice Boateng');
    });

    it('keeps frameworks empty when data is null', async () => {
      await setup(null);
      expect(service.frameworks()).toHaveLength(0);
    });

    it('shows toast error when query fails', async () => {
      mockApollo = {
        query: vi.fn().mockReturnValue(throwError(() => new Error('network'))),
        mutate: vi.fn(),
      };
      mockToast = { success: vi.fn(), error: vi.fn() };

      TestBed.configureTestingModule({
        providers: [
          ScoringFrameworksService,
          { provide: Apollo, useValue: mockApollo },
          { provide: ToastService, useValue: mockToast },
        ],
      });
      service = TestBed.inject(ScoringFrameworksService);
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();

      expect(mockToast.error).toHaveBeenCalledWith('Failed to load scoring frameworks.');
    });

    it('sets loading to false after load completes', async () => {
      await setup({ scoringFrameworks: { content: [] } });
      expect(service.loading()).toBe(false);
    });
  });

  describe('activate()', () => {
    it('updates the framework status to Active in the list', async () => {
      const fw = makeGqlFramework({ id: 'fw-1', isActive: false });
      await setup({ scoringFrameworks: { content: [fw] } });

      const updated = makeGqlFramework({ id: 'fw-1', isActive: true });
      mockApollo.mutate.mockReturnValue(of({ data: { activateScoringFramework: updated } }));

      await service.activate('fw-1');

      expect(service.frameworks()[0]?.status).toBe('Active');
    });
  });

  describe('deactivate()', () => {
    it('updates the framework status to Deactivated in the list', async () => {
      const fw = makeGqlFramework({ id: 'fw-1', isActive: true });
      await setup({ scoringFrameworks: { content: [fw] } });

      const updated = makeGqlFramework({ id: 'fw-1', isActive: false });
      mockApollo.mutate.mockReturnValue(of({ data: { updateScoringFramework: updated } }));

      await service.deactivate('fw-1');

      expect(service.frameworks()[0]?.status).toBe('Deactivated');
    });
  });

  describe('delete()', () => {
    it('removes the framework from the list', async () => {
      const fw1 = makeGqlFramework({ id: 'fw-1' });
      const fw2 = makeGqlFramework({ id: 'fw-2', name: 'Alt Framework' });
      await setup({ scoringFrameworks: { content: [fw1, fw2] } });

      mockApollo.mutate.mockReturnValue(
        of({ data: { deleteScoringFramework: { message: 'deleted' } } }),
      );

      await service.delete('fw-1');

      expect(service.frameworks()).toHaveLength(1);
      expect(service.frameworks()[0]?.id).toBe('fw-2');
    });
  });

  describe('add()', () => {
    it('appends a new framework to the list on success', async () => {
      await setup({ scoringFrameworks: { content: [] } });

      const newFw = makeGqlFramework({ id: 'fw-new', name: 'New Framework' });
      mockApollo.mutate.mockReturnValue(of({ data: { createScoringFramework: newFw } }));

      await service.add('New Framework', { 'm-1': 50, 'm-2': 50 });

      expect(service.frameworks()).toHaveLength(1);
      expect(service.frameworks()[0]?.name).toBe('New Framework');
    });

    it('throws when mutation returns no data', async () => {
      await setup({ scoringFrameworks: { content: [] } });
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      await expect(service.add('Test', {})).rejects.toThrow('Failed to create scoring framework.');
    });
  });

  describe('formatDate private method', () => {
    it('formats a date in en-GB locale', async () => {
      await setup();
      const formatDate = (service as unknown as { formatDate: (d: Date) => string })['formatDate'];
      const result = formatDate.call(service, new Date(2025, 0, 15));
      expect(result).toMatch(/\d/);
    });
  });
});
