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
    localStorage.clear();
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

  describe('framework details and usage', () => {
    type Options = {
      query: { definitions: { name?: { value: string } }[] };
      variables?: { id?: string };
    };
    const operationName = (options: Options) => options.query.definitions[0]?.name?.value;
    const framework = {
      id: 'fw-1',
      name: 'Standard Framework',
      isActive: true,
      metricConfigurations: [{ id: 'mc-1', metric: { id: 'm-1', name: 'Quality' }, weight: 40 }],
    };
    // p-1 uses fw-1 and fw-2, p-2 uses fw-2, p-3 has no frameworks
    const piFrameworks: Record<string, string[]> = { 'p-1': ['fw-1', 'fw-2'], 'p-2': ['fw-2'] };
    const backend = (overrides: Partial<Record<string, (options: Options) => unknown>> = {}) =>
      mockApollo.query.mockImplementation((options: Options) => {
        const name = operationName(options) ?? '';
        const custom = overrides[name];
        if (custom) return custom(options);
        if (name === 'GetScoringFramework') return of({ data: { scoringFramework: framework } });
        if (name === 'GetPiCodes') {
          return of({
            data: {
              piPeriods: {
                content: [
                  { id: 'p-1', code: 'PI-1' },
                  { id: 'p-2', code: 'PI-2' },
                  { id: 'p-3', code: 'PI-3' },
                ],
              },
            },
          });
        }
        const id = options.variables?.id ?? '';
        return of({
          data: {
            piPeriod:
              id in piFrameworks
                ? { id, scoringFrameworks: (piFrameworks[id] ?? []).map((i) => ({ id: i })) }
                : null,
          },
        });
      });

    describe('getById()', () => {
      it('maps a framework detail including its metrics and the PI codes that use it', async () => {
        await setup();
        backend();

        const detail = await service.getById('fw-1');

        expect(detail.status).toBe('Active');
        expect(detail.metrics).toEqual([
          { id: 'm-1', configId: 'mc-1', name: 'Quality', weight: 40 },
        ]);
        expect(detail.piCodes).toEqual(['PI-1']);
      });

      it('lists every PI that uses the framework', async () => {
        await setup();
        backend();

        const detail = await service.getById('fw-2');

        expect(detail.piCodes).toEqual(['PI-1', 'PI-2']);
      });

      it('has no PI codes, as an empty list, for a framework no PI uses', async () => {
        await setup();
        backend();

        const detail = await service.getById('fw-9');

        expect(detail.piCodes).toEqual([]);
      });

      it('maps status "Deactivated" and defaults the metrics to an empty list when missing', async () => {
        await setup();
        backend({
          GetScoringFramework: () =>
            of({
              data: {
                scoringFramework: {
                  id: 'fw-2',
                  name: 'Other',
                  isActive: false,
                  metricConfigurations: undefined,
                },
              },
            }),
        });

        const detail = await service.getById('fw-2');

        expect(detail.status).toBe('Deactivated');
        expect(detail.metrics).toEqual([]);
      });

      it('still returns the framework, with the PI codes as null, when the usage cannot be read', async () => {
        await setup();
        backend({ GetPiCodes: () => throwError(() => new Error('403')) });

        const detail = await service.getById('fw-1');

        expect(detail.name).toBe('Standard Framework');
        expect(detail.metrics).toHaveLength(1);
        expect(detail.piCodes).toBeNull();
      });

      it('does not ask the framework request for its PI periods', async () => {
        await setup();
        backend();

        await service.getById('fw-1');

        const call = mockApollo.query.mock.calls.find(
          (c) => operationName(c[0]) === 'GetScoringFramework',
        );
        expect(JSON.stringify(call?.[0].query)).not.toContain('piPeriods');
      });

      it('reuses the usage that is already loaded instead of asking again', async () => {
        await setup();
        backend();
        await service.loadUsage();
        mockApollo.query.mockClear();
        backend();

        await service.getById('fw-1');

        const names = mockApollo.query.mock.calls.map((c) => operationName(c[0]));
        expect(names).toEqual(['GetScoringFramework']);
      });

      it('still rejects when the framework itself cannot be loaded', async () => {
        await setup();
        backend({ GetScoringFramework: () => throwError(() => new Error('network down')) });

        await expect(service.getById('fw-1')).rejects.toThrow('network down');
      });
    });

    describe('loadUsage()', () => {
      it('maps each framework to the codes of the PIs that use it', async () => {
        await setup();
        backend();

        const usage = await service.loadUsage();

        expect(usage).toEqual({ 'fw-1': ['PI-1'], 'fw-2': ['PI-1', 'PI-2'] });
        expect(service.usage()).toEqual(usage);
      });

      it('starts with the usage unknown', async () => {
        await setup();

        expect(service.usage()).toBeNull();
        expect(service.unfinishedPiUsage()).toBeNull();
      });

      it('tracks separately the frameworks used by PIs that are not completed', async () => {
        await setup();
        backend({
          GetPiCodes: () =>
            of({
              data: {
                piPeriods: {
                  content: [
                    { id: 'p-1', code: 'PI-1', status: 'COMPLETED' },
                    { id: 'p-2', code: 'PI-2', status: 'ONGOING' },
                    { id: 'p-3', code: 'PI-3', status: 'COMPLETED' },
                  ],
                },
              },
            }),
        });

        await service.loadUsage();

        // fw-1 is only in the completed PI-1, fw-2 is in PI-1 and the ongoing PI-2
        expect(service.usage()).toEqual({ 'fw-1': ['PI-1'], 'fw-2': ['PI-1', 'PI-2'] });
        expect(service.unfinishedPiUsage()).toEqual({ 'fw-2': ['PI-2'] });
      });

      it('clears the unfinished-PI usage when the usage cannot be read', async () => {
        await setup();
        backend();
        await service.loadUsage();
        backend({ GetPiCodes: () => throwError(() => new Error('403')) });

        await service.loadUsage();

        expect(service.unfinishedPiUsage()).toBeNull();
      });

      it('asks for the PI list a page at a time and does not report an expected failure to the user', async () => {
        await setup();
        backend();

        await service.loadUsage();

        const piList = mockApollo.query.mock.calls.find(
          (c) => operationName(c[0]) === 'GetPiCodes',
        );
        expect(piList?.[0].variables).toEqual({ input: { page: { page: 0, pageSize: 100 } } });
        expect(piList?.[0].context).toEqual(expect.objectContaining({ silentNetworkError: true }));
        const perPi = mockApollo.query.mock.calls.filter(
          (c) => operationName(c[0]) === 'GetPiFrameworkIds',
        );
        expect(perPi.map((c) => c[0].variables.id)).toEqual(['p-1', 'p-2', 'p-3']);
      });

      it('keeps requesting PI pages until the last one so no PI is missed', async () => {
        await setup();
        const pages = [
          { content: [{ id: 'p-1', code: 'PI-1' }], meta: { totalPages: 2 } },
          { content: [{ id: 'p-2', code: 'PI-2' }], meta: { totalPages: 2 } },
        ];
        backend({
          GetPiCodes: (o) =>
            of({
              data: {
                piPeriods:
                  pages[(o.variables as { input: { page: { page: number } } }).input.page.page],
              },
            }),
        });

        const usage = await service.loadUsage();

        const requested = mockApollo.query.mock.calls
          .filter((c) => operationName(c[0]) === 'GetPiCodes')
          .map((c) => c[0].variables.input.page.page);
        expect(requested).toEqual([0, 1]);
        expect(usage).toEqual({ 'fw-1': ['PI-1'], 'fw-2': ['PI-1', 'PI-2'] });
      });

      it('is null and clears an earlier result when the PI list cannot be read', async () => {
        await setup();
        backend();
        await service.loadUsage();
        backend({ GetPiCodes: () => throwError(() => new Error('403')) });

        await expect(service.loadUsage()).resolves.toBeNull();

        expect(service.usage()).toBeNull();
      });

      it('is null when one PI cannot be read, since the usage would be incomplete', async () => {
        await setup();
        backend({
          GetPiFrameworkIds: (o) =>
            o.variables?.id === 'p-2'
              ? throwError(() => new Error('boom'))
              : of({ data: { piPeriod: null } }),
        });

        await expect(service.loadUsage()).resolves.toBeNull();
      });

      it('treats a PI that no longer exists as using no framework', async () => {
        await setup();
        backend({ GetPiFrameworkIds: () => of({ data: { piPeriod: null } }) });

        await expect(service.loadUsage()).resolves.toEqual({});
      });

      it('is empty when there are no PIs', async () => {
        await setup();
        backend({ GetPiCodes: () => of({ data: { piPeriods: { content: [] } } }) });

        await expect(service.loadUsage()).resolves.toEqual({});
      });
    });
  });

  describe('getMetrics()', () => {
    const metricsResponse = (configs: unknown) =>
      of({ data: { scoringFramework: { id: 'fw-1', metricConfigurations: configs } } });

    it('maps the metric rows without asking for the PI codes', async () => {
      await setup();
      mockApollo.query.mockReturnValue(
        metricsResponse([{ id: 'mc-1', metric: { id: 'm-1', name: 'Quality' }, weight: 0.4 }]),
      );

      const metrics = await service.getMetrics('fw-1');

      expect(metrics).toEqual([{ id: 'm-1', configId: 'mc-1', name: 'Quality', weight: 0.4 }]);
      const options = mockApollo.query.mock.calls.at(-1)?.[0];
      expect(options.variables).toEqual({ id: 'fw-1' });
      expect(options.fetchPolicy).toBe('network-only');
      expect(JSON.stringify(options.query)).not.toContain('piPeriods');
    });

    it('defaults to no metrics when the framework has none', async () => {
      await setup();
      mockApollo.query.mockReturnValue(metricsResponse(undefined));

      await expect(service.getMetrics('fw-1')).resolves.toEqual([]);
    });

    it('can suppress the global not-found toast for background lookups', async () => {
      await setup();
      mockApollo.query.mockReturnValue(metricsResponse([]));

      await service.getMetrics('fw-1', true);

      expect(mockApollo.query.mock.calls.at(-1)?.[0].context).toEqual({ silentNotFound: true });
    });

    it('lets a failed lookup reject', async () => {
      await setup();
      mockApollo.query.mockReturnValue(throwError(() => new Error('network down')));

      await expect(service.getMetrics('fw-1')).rejects.toThrow('network down');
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
    it('activates through the backend', async () => {
      const fw = makeGqlFramework({ id: 'fw-1', isActive: false });
      await setup({ scoringFrameworks: { content: [fw] } });
      mockApollo.mutate.mockReturnValue(
        of({
          data: { activateScoringFramework: makeGqlFramework({ id: 'fw-1', isActive: true }) },
        }),
      );

      await expect(service.activate('fw-1')).resolves.toBeUndefined();
    });

    it('rethrows a server error and changes nothing', async () => {
      const fw = makeGqlFramework({ id: 'fw-1', isActive: false });
      await setup({ scoringFrameworks: { content: [fw] } });
      const other = new CombinedGraphQLErrors({ data: null, errors: [{ message: 'Boom' }] });
      mockApollo.mutate.mockReturnValue(throwError(() => other));

      await expect(service.activate('fw-1')).rejects.toBe(other);

      expect(service.frameworks()[0]?.status).toBe('Deactivated');
    });

    it('rethrows errors that are not GraphQL errors', async () => {
      const fw = makeGqlFramework({ id: 'fw-1', isActive: false });
      await setup({ scoringFrameworks: { content: [fw] } });
      mockApollo.mutate.mockReturnValue(throwError(() => new Error('network down')));

      await expect(service.activate('fw-1')).rejects.toThrow('network down');

      expect(service.frameworks()[0]?.status).toBe('Deactivated');
    });

    it('also marks the framework in the table rows', async () => {
      const fw = makeGqlFramework({ id: 'fw-1', isActive: false });
      await setup({ scoringFrameworks: { content: [fw] } });
      await service.loadTablePage();
      mockApollo.mutate.mockReturnValue(
        of({ data: { activateScoringFramework: { ...fw, isActive: true } } }),
      );

      await service.activate('fw-1');

      expect(service.tableRows()[0]?.status).toBe('Active');
    });

    it('updates the framework status to Active in the list', async () => {
      const fw = makeGqlFramework({ id: 'fw-1', isActive: false });
      await setup({ scoringFrameworks: { content: [fw] } });

      const updated = makeGqlFramework({ id: 'fw-1', isActive: true });
      mockApollo.mutate.mockReturnValue(of({ data: { activateScoringFramework: updated } }));

      await service.activate('fw-1');

      expect(service.frameworks()[0]?.status).toBe('Active');
    });

    it('keeps other active frameworks active when another one is activated', async () => {
      const fw1 = makeGqlFramework({ id: 'fw-1', isActive: true });
      const fw2 = makeGqlFramework({ id: 'fw-2', name: 'Alt Framework', isActive: false });
      await setup({ scoringFrameworks: { content: [fw1, fw2] } });

      const updatedFw2 = makeGqlFramework({ id: 'fw-2', name: 'Alt Framework', isActive: true });
      mockApollo.mutate.mockReturnValue(of({ data: { activateScoringFramework: updatedFw2 } }));

      await service.activate('fw-2');

      const list = service.frameworks();
      expect(list.find((f) => f.id === 'fw-2')?.status).toBe('Active');
      expect(list.find((f) => f.id === 'fw-1')?.status).toBe('Active');
    });

    it('leaves the list unchanged when mutation returns no data', async () => {
      const fw = makeGqlFramework({ id: 'fw-1', isActive: false });
      await setup({ scoringFrameworks: { content: [fw] } });

      mockApollo.mutate.mockReturnValue(of({ data: null }));

      await service.activate('fw-1');

      expect(service.frameworks()[0]?.status).toBe('Deactivated');
    });

    it('does not treat frameworks that were never activated as Active', async () => {
      await setup({ scoringFrameworks: { content: [makeGqlFramework({ isActive: false })] } });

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
