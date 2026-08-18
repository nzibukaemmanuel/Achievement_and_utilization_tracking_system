import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { CombinedGraphQLErrors } from '@apollo/client';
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
  const setup = async (queryData: unknown = { scoringFrameworks: { content: [] } }) => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: vi.fn().mockReturnValue(of({ data: queryData })),
      mutate: vi.fn().mockReturnValue(of({ data: null })),
    };

    TestBed.configureTestingModule({
      providers: [ScoringFrameworksService, { provide: Apollo, useValue: mockApollo }],
    });

    service = TestBed.inject(ScoringFrameworksService);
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

    it('sets loading to false after load completes', async () => {
      await setup({ scoringFrameworks: { content: [] } });
      expect(service.loading()).toBe(false);
    });

    it('maps createdAt to a formatted date string when present', async () => {
      await setup({
        scoringFrameworks: {
          content: [makeGqlFramework({ createdAt: '2025-01-15T00:00:00.000Z' })],
        },
      });
      expect(service.frameworks()[0]?.createdAt).toMatch(/\d/);
    });

    it('defaults createdBy to empty string when missing', async () => {
      await setup({
        scoringFrameworks: {
          content: [makeGqlFramework({ createdBy: undefined })],
        },
      });
      expect(service.frameworks()[0]?.createdBy).toBe('');
    });

    it('defaults weights to an empty record when metricConfigurations is missing', async () => {
      await setup({
        scoringFrameworks: {
          content: [makeGqlFramework({ metricConfigurations: undefined })],
        },
      });
      expect(service.frameworks()[0]?.weights).toEqual({});
    });

    it('silently swallows a FORBIDDEN GraphQL error and keeps frameworks empty', async () => {
      TestBed.resetTestingModule();
      const forbiddenError = new CombinedGraphQLErrors({
        data: null,
        errors: [{ message: 'Forbidden', extensions: { classification: 'FORBIDDEN' } }],
      });
      mockApollo = {
        query: vi.fn().mockReturnValue(throwError(() => forbiddenError)),
        mutate: vi.fn().mockReturnValue(of({ data: null })),
      };
      TestBed.configureTestingModule({
        providers: [ScoringFrameworksService, { provide: Apollo, useValue: mockApollo }],
      });
      service = TestBed.inject(ScoringFrameworksService);
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();

      expect(service.frameworks()).toHaveLength(0);
      expect(service.loading()).toBe(false);
    });

    it('swallows a non-FORBIDDEN error (handled by errorLink) without throwing', async () => {
      TestBed.resetTestingModule();
      mockApollo = {
        query: vi.fn().mockReturnValue(throwError(() => new Error('network down'))),
        mutate: vi.fn().mockReturnValue(of({ data: null })),
      };
      TestBed.configureTestingModule({
        providers: [ScoringFrameworksService, { provide: Apollo, useValue: mockApollo }],
      });
      service = TestBed.inject(ScoringFrameworksService);
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();

      expect(service.frameworks()).toHaveLength(0);
      expect(service.loading()).toBe(false);
    });
  });

  describe('getById()', () => {
    it('maps a framework detail including metrics and piCodes', async () => {
      await setup();
      mockApollo.query.mockReturnValue(
        of({
          data: {
            scoringFramework: {
              id: 'fw-1',
              name: 'Standard Framework',
              isActive: true,
              metricConfigurations: [
                { id: 'mc-1', metric: { id: 'm-1', name: 'Quality' }, weight: 40 },
              ],
              piPeriods: [{ id: 'p-1', code: 'PI-1' }],
            },
          },
        }),
      );

      const detail = await service.getById('fw-1');

      expect(detail.status).toBe('Active');
      expect(detail.metrics).toEqual([
        { id: 'm-1', configId: 'mc-1', name: 'Quality', weight: 40 },
      ]);
      expect(detail.piCodes).toEqual(['PI-1']);
    });

    it('maps status "Deactivated" and defaults metrics/piCodes to empty arrays when missing', async () => {
      await setup();
      mockApollo.query.mockReturnValue(
        of({
          data: {
            scoringFramework: {
              id: 'fw-2',
              name: 'Other Framework',
              isActive: false,
              metricConfigurations: undefined,
              piPeriods: undefined,
            },
          },
        }),
      );

      const detail = await service.getById('fw-2');

      expect(detail.status).toBe('Deactivated');
      expect(detail.metrics).toEqual([]);
      expect(detail.piCodes).toEqual([]);
    });
  });

  describe('update()', () => {
    it('updates the matching framework in the list on success', async () => {
      const fw = makeGqlFramework({ id: 'fw-1', name: 'Old Name' });
      await setup({ scoringFrameworks: { content: [fw] } });

      const updatedGql = makeGqlFramework({ id: 'fw-1', name: 'New Name' });
      mockApollo.mutate.mockReturnValue(of({ data: { updateScoringFramework: updatedGql } }));

      await service.update('fw-1', 'New Name', [{ metricId: 'm-1', weight: 100 }]);

      expect(service.frameworks()[0]?.name).toBe('New Name');
    });

    it('leaves the list unchanged when mutation returns no data', async () => {
      const fw = makeGqlFramework({ id: 'fw-1', name: 'Old Name' });
      await setup({ scoringFrameworks: { content: [fw] } });

      mockApollo.mutate.mockReturnValue(of({ data: null }));

      await service.update('fw-1', 'New Name', []);

      expect(service.frameworks()[0]?.name).toBe('Old Name');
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

    it('deactivates other previously active frameworks when a new one is activated', async () => {
      const fw1 = makeGqlFramework({ id: 'fw-1', isActive: true });
      const fw2 = makeGqlFramework({ id: 'fw-2', name: 'Alt Framework', isActive: false });
      await setup({ scoringFrameworks: { content: [fw1, fw2] } });

      const updatedFw2 = makeGqlFramework({ id: 'fw-2', name: 'Alt Framework', isActive: true });
      mockApollo.mutate.mockReturnValue(of({ data: { activateScoringFramework: updatedFw2 } }));

      await service.activate('fw-2');

      const list = service.frameworks();
      expect(list.find((f) => f.id === 'fw-2')?.status).toBe('Active');
      expect(list.find((f) => f.id === 'fw-1')?.status).toBe('Deactivated');
    });

    it('leaves the list unchanged when mutation returns no data', async () => {
      const fw = makeGqlFramework({ id: 'fw-1', isActive: false });
      await setup({ scoringFrameworks: { content: [fw] } });

      mockApollo.mutate.mockReturnValue(of({ data: null }));

      await service.activate('fw-1');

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

  describe('loadIfNeeded()', () => {
    it('does not refetch once the initial load has already completed', async () => {
      await setup({ scoringFrameworks: { content: [makeGqlFramework()] } });
      mockApollo.query.mockClear();

      service.loadIfNeeded();
      await Promise.resolve();

      expect(mockApollo.query).not.toHaveBeenCalled();
    });

    it('still fetches if called before the initial load has resolved', () => {
      TestBed.resetTestingModule();
      mockApollo = {
        query: vi.fn().mockReturnValue(of({ data: { scoringFrameworks: { content: [] } } })),
        mutate: vi.fn().mockReturnValue(of({ data: null })),
      };
      TestBed.configureTestingModule({
        providers: [ScoringFrameworksService, { provide: Apollo, useValue: mockApollo }],
      });
      service = TestBed.inject(ScoringFrameworksService);
      expect(mockApollo.query).toHaveBeenCalledTimes(1);

      service.loadIfNeeded();

      expect(mockApollo.query).toHaveBeenCalledTimes(2);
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
