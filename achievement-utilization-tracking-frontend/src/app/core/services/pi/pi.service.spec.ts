import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { CombinedGraphQLErrors } from '@apollo/client';
import { Apollo } from 'apollo-angular';
import { ToastService } from '@core/services/toast/toast.service';
import {
  FrameworkAssignmentRefusedError,
  FrameworkChangeBlockedError,
  FrameworkRemovalBlockedError,
  PiService,
} from './pi.service';
import type { CreatePiInput } from '@core/types/pi.types';

const defaultMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };

const makeGqlPi = (
  overrides: Partial<{
    id: string;
    code: string;
    startDate: string;
    endDate: string | null;
    status: string;
  }> = {},
) => ({
  id: '1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'UPCOMING' as const,
  ...overrides,
});

describe('PiService', () => {
  let service: PiService;
  let mockApollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  const setup = (queryData?: unknown) => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: vi
        .fn()
        .mockReturnValue(
          of({ data: queryData ?? { piPeriods: { content: [], meta: defaultMeta } } }),
        ),
      mutate: vi.fn().mockReturnValue(of({ data: null })),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        PiService,
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
      ],
    });

    service = TestBed.inject(PiService);
  };

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  describe('load()', () => {
    it('populates piPeriods signal from GraphQL response', async () => {
      const gqlPi = makeGqlPi();
      setup({ piPeriods: { content: [gqlPi], meta: defaultMeta } });

      await service.load();

      expect(service.piPeriods()).toHaveLength(1);
      expect(service.piPeriods()[0]?.id).toBe('1');
      expect(service.piPeriods()[0]?.code).toBe('PI-25.1');
    });

    it('leaves piPeriods empty when data is null', async () => {
      setup(null);
      await service.load();
      expect(service.piPeriods()).toHaveLength(0);
    });

    it('does not update piPeriods or meta when the query resolves with no data', async () => {
      setup();
      mockApollo.query.mockReturnValue(of({ data: null }));

      const gqlPi = makeGqlPi();
      service.piPeriods.set([gqlPi as never]);

      await service.load();

      expect(service.piPeriods()).toEqual([gqlPi]);
      expect(service.meta()).toEqual(defaultMeta);
    });

    it('sets loading to false after successful load', async () => {
      setup();
      await service.load();
      expect(service.loading()).toBe(false);
    });

    it('maps endDate to null when absent', async () => {
      const gqlPi = makeGqlPi({ endDate: null });
      setup({ piPeriods: { content: [gqlPi], meta: defaultMeta } });

      await service.load();

      expect(service.piPeriods()[0]?.endDate).toBeNull();
    });
  });

  describe('loadTablePage()', () => {
    it('populates tableRows and tableMeta from the GraphQL response', async () => {
      const gqlPi = makeGqlPi();
      const meta = { totalElements: 1, totalPages: 1, currentPage: 0 };
      setup({ piPeriods: { content: [gqlPi], meta } });

      await service.loadTablePage({ page: 1, pageSize: 10 });

      expect(service.tableRows()).toHaveLength(1);
      expect(service.tableRows()[0]?.id).toBe('1');
      expect(service.tableMeta()).toEqual(meta);
    });

    it('never touches the unpaginated piPeriods cache', async () => {
      setup({ piPeriods: { content: [makeGqlPi()], meta: defaultMeta } });
      await service.loadTablePage({ page: 1, pageSize: 10 });
      expect(service.piPeriods()).toHaveLength(0);
    });

    it('sends a zero-indexed page and the requested pageSize to the backend', async () => {
      setup();
      await service.loadTablePage({ page: 3, pageSize: 25 });

      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: expect.objectContaining({
            input: expect.objectContaining({
              page: expect.objectContaining({ page: 2, pageSize: 25 }),
            }),
          }),
        }),
      );
    });

    it('forwards name and status filters to the backend', async () => {
      setup();
      await service.loadTablePage({ page: 1, pageSize: 10, name: 'PI-25', status: 'ONGOING' });

      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: expect.objectContaining({
            input: expect.objectContaining({ name: 'PI-25', status: 'ONGOING' }),
          }),
        }),
      );
    });

    it('sets tableLoading to false after completion', async () => {
      setup();
      await service.loadTablePage({ page: 1, pageSize: 10 });
      expect(service.tableLoading()).toBe(false);
    });

    it('leaves tableRows and tableMeta unchanged when data is null', async () => {
      setup(null);
      await service.loadTablePage({ page: 1, pageSize: 10 });
      expect(service.tableRows()).toHaveLength(0);
      expect(service.tableMeta()).toEqual(defaultMeta);
    });
  });

  describe('loadIfNeeded()', () => {
    it('does not refetch once an unfiltered load has already completed', async () => {
      setup();
      await service.load();
      mockApollo.query.mockClear();

      service.loadIfNeeded();
      await Promise.resolve();

      expect(mockApollo.query).not.toHaveBeenCalled();
    });

    it('fetches when called before any load has completed', () => {
      setup();
      service.loadIfNeeded();
      expect(mockApollo.query).toHaveBeenCalled();
    });

    it('still fetches after a filtered load, since only unfiltered loads mark it as loaded', async () => {
      setup();
      await service.load({ name: 'PI-25' });
      mockApollo.query.mockClear();

      service.loadIfNeeded();
      await Promise.resolve();

      expect(mockApollo.query).toHaveBeenCalled();
    });
  });

  describe('create()', () => {
    it('prepends a newly created PI to the list', async () => {
      setup();

      const newGqlPi = makeGqlPi({ id: '99', code: 'PI-25.2', status: 'UPCOMING' });
      mockApollo.mutate.mockReturnValue(of({ data: { createNewPiPeriod: newGqlPi } }));

      const input: CreatePiInput = {
        code: 'PI-25.2',
        startDate: new Date('2025-04-01'),
        endDate: new Date('2025-06-30'),
        scoringFrameworkIds: ['5'],
      };

      await service.create(input);

      expect(service.piPeriods()).toHaveLength(1);
      expect(service.piPeriods()[0]?.id).toBe('99');
    });

    it('sends every chosen framework as frameworkIds', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(
        of({ data: { createNewPiPeriod: makeGqlPi({ id: '99', code: 'PI-25.2' }) } }),
      );

      await service.create({
        code: 'PI-25.2',
        startDate: new Date('2025-04-01'),
        endDate: new Date('2025-06-30'),
        scoringFrameworkIds: ['5', '7'],
      });

      const sent = mockApollo.mutate.mock.calls[0][0].variables.input;
      expect(sent.frameworkIds).toEqual(['5', '7']);
      expect(sent).not.toHaveProperty('frameworkId');
    });

    it('returns the id of the new PI', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(
        of({ data: { createNewPiPeriod: makeGqlPi({ id: '99', code: 'PI-25.2' }) } }),
      );

      await expect(
        service.create({
          code: 'PI-25.2',
          startDate: new Date('2025-04-01'),
          endDate: new Date('2025-06-30'),
          scoringFrameworkIds: ['5'],
        }),
      ).resolves.toBe('99');
    });

    it('throws when startDate is missing', async () => {
      setup();

      const input: CreatePiInput = {
        code: 'PI-25.2',
        startDate: null,
        endDate: new Date('2025-06-30'),
        scoringFrameworkIds: ['5'],
      };

      await expect(service.create(input)).rejects.toThrow('Start and end dates are required.');
    });

    it('throws when endDate is missing', async () => {
      setup();

      const input: CreatePiInput = {
        code: 'PI-25.2',
        startDate: new Date('2025-04-01'),
        endDate: null,
        scoringFrameworkIds: ['5'],
      };

      await expect(service.create(input)).rejects.toThrow('Start and end dates are required.');
    });

    it('throws when mutation returns no data', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      const input: CreatePiInput = {
        code: 'PI-25.2',
        startDate: new Date('2025-04-01'),
        endDate: new Date('2025-06-30'),
        scoringFrameworkIds: ['5'],
      };

      await expect(service.create(input)).rejects.toThrow('Failed to create PI period.');
    });
  });

  describe('activate()', () => {
    it('updates the matching PI status to ONGOING', async () => {
      const gqlPi = makeGqlPi({ id: '1', status: 'UPCOMING' });
      setup({ piPeriods: { content: [gqlPi], meta: defaultMeta } });
      await service.load();

      const updatedGqlPi = makeGqlPi({ id: '1', status: 'ONGOING' });
      mockApollo.mutate.mockReturnValue(of({ data: { updatePiPeriod: updatedGqlPi } }));

      await service.activate('1');

      expect(service.piPeriods()[0]?.status).toBe('ONGOING');
    });
  });

  describe('deactivate()', () => {
    it('updates the matching PI status to UPCOMING', async () => {
      const gqlPi = makeGqlPi({ id: '1', status: 'ONGOING' });
      setup({ piPeriods: { content: [gqlPi], meta: defaultMeta } });
      await service.load();

      const updatedGqlPi = makeGqlPi({ id: '1', status: 'UPCOMING' });
      mockApollo.mutate.mockReturnValue(of({ data: { updatePiPeriod: updatedGqlPi } }));

      await service.deactivate('1');

      expect(service.piPeriods()[0]?.status).toBe('UPCOMING');
    });

    it('leaves non-matching PIs unchanged when setting status', async () => {
      const pi1 = makeGqlPi({ id: '1', status: 'ONGOING' });
      const pi2 = makeGqlPi({ id: '2', code: 'PI-25.2', status: 'ENDED' });
      setup({ piPeriods: { content: [pi1, pi2], meta: defaultMeta } });
      await service.load();

      mockApollo.mutate.mockReturnValue(of({ data: {} }));

      await service.deactivate('1');

      expect(service.piPeriods()[1]?.id).toBe('2');
      expect(service.piPeriods()[1]?.status).toBe('ENDED');
    });
  });

  describe('delete()', () => {
    it('removes the PI from the list by id', async () => {
      const pi1 = makeGqlPi({ id: '1' });
      const pi2 = makeGqlPi({ id: '2', code: 'PI-25.2' });
      setup({ piPeriods: { content: [pi1, pi2], meta: defaultMeta } });
      await service.load();

      mockApollo.mutate.mockReturnValue(of({ data: { deletePiPeriod: { message: 'ok' } } }));

      await service.delete('1');

      expect(service.piPeriods()).toHaveLength(1);
      expect(service.piPeriods()[0]?.id).toBe('2');
    });
  });

  describe('getById()', () => {
    it('returns a mapped PI when data is present', async () => {
      const gqlPi = makeGqlPi({ id: '5', code: 'PI-26.1' });
      setup();
      mockApollo.query.mockReturnValue(of({ data: { piPeriod: gqlPi } }));
      const result = await service.getById('5');
      expect(result.id).toBe('5');
      expect(result.code).toBe('PI-26.1');
    });

    it('throws when piPeriod data is null', async () => {
      setup();
      mockApollo.query.mockReturnValue(of({ data: { piPeriod: null } }));
      await expect(service.getById('5')).rejects.toThrow('PI period not found.');
    });
  });

  describe('getProjectScores()', () => {
    it('returns scores data when available', async () => {
      setup();
      const scores = { projectScores: [], metricColumns: ['Quality'] };
      mockApollo.query.mockReturnValue(
        of({ data: { getProjectScoresWithTargetAchievement: scores } }),
      );
      const result = await service.getProjectScores('pi-1', 'fw-1');
      expect(result.metricColumns).toContain('Quality');
    });

    it('asks the backend for the scores of the given framework', async () => {
      setup();
      mockApollo.query.mockReturnValue(
        of({
          data: {
            getProjectScoresWithTargetAchievement: { projectScores: [], metricColumns: [] },
          },
        }),
      );
      await service.getProjectScores('pi-1', 'fw-2');
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { piPeriodId: 'pi-1', frameworkId: 'fw-2' } }),
      );
    });

    it('throws when data is null', async () => {
      setup();
      mockApollo.query.mockReturnValue(
        of({ data: { getProjectScoresWithTargetAchievement: null } }),
      );
      await expect(service.getProjectScores('pi-1', 'fw-1')).rejects.toThrow(
        'Project scores not found.',
      );
    });
  });

  describe('getProjectScoresForFrameworks()', () => {
    const response = (
      metricColumns: string[],
      rows: { id: string; scores: (number | null)[]; ta: number }[],
    ) => ({
      piPeriod: { id: 'pi-1', code: 'PI-26.1' },
      metricColumns,
      projectScores: rows.map((r) => ({
        project: { id: r.id, name: r.id, status: 'Active' },
        metricScores: r.scores.map((score, i) =>
          score === null ? null : { metricId: String(i), achievedScore: score },
        ),
        targetAchievement: r.ta,
      })),
    });

    it('returns an empty result without calling the backend when there are no frameworks', async () => {
      setup();
      mockApollo.query.mockClear();
      const result = await service.getProjectScoresForFrameworks('pi-1', []);
      expect(result.projectScores).toEqual([]);
      expect(result.metricColumns).toEqual([]);
      expect(mockApollo.query).not.toHaveBeenCalled();
    });

    it('merges the projects and unites the metric columns by name', async () => {
      setup();
      mockApollo.query.mockImplementation((options: { variables: { frameworkId: string } }) =>
        of({
          data: {
            getProjectScoresWithTargetAchievement:
              options.variables.frameworkId === 'fw-1'
                ? response(['Quality', 'Delivery'], [{ id: 'p-1', scores: [10, 20], ta: 80 }])
                : response(['Delivery', 'Security'], [{ id: 'p-2', scores: [30, 40], ta: 90 }]),
          },
        }),
      );
      const result = await service.getProjectScoresForFrameworks('pi-1', ['fw-1', 'fw-2']);

      expect(result.metricColumns).toEqual(['Quality', 'Delivery', 'Security']);
      expect(result.projectScores.map((p) => p.project.id)).toEqual(['p-1', 'p-2']);
      const scoresOf = (id: string) =>
        result.projectScores
          .find((p) => p.project.id === id)
          ?.metricScores.map((m) => m?.achievedScore ?? null);
      expect(scoresOf('p-1')).toEqual([10, 20, null]);
      expect(scoresOf('p-2')).toEqual([null, 30, 40]);
    });
  });

  describe('update()', () => {
    const input: CreatePiInput = {
      code: 'PI-25.7',
      startDate: new Date('2025-04-01'),
      endDate: new Date('2025-06-30'),
      scoringFrameworkIds: ['5', '7'],
    };

    function mockQueryWithFrameworks(ids: string[]): void {
      mockApollo.query.mockReturnValue(
        of({
          data: {
            piPeriod: {
              ...makeGqlPi({ id: '7', code: 'PI-25.7' }),
              scoringFrameworks: ids.map((id) => ({
                id,
                name: `FW ${id}`,
                projectCount: 0,
                isActive: true,
              })),
            },
          },
        }),
      );
    }

    it('sends the dates the user picked, not their UTC equivalent', async () => {
      setup();
      mockQueryWithFrameworks(['5', '7']);
      mockApollo.mutate.mockReturnValue(of({ data: { updatePiPeriod: makeGqlPi({ id: '7' }) } }));

      await service.update('7', {
        ...input,
        startDate: new Date(2026, 8, 1),
        endDate: new Date(2026, 10, 30),
      });

      expect(mockApollo.mutate.mock.calls[0][0].variables.input).toMatchObject({
        startDate: '2026-09-01',
        endDate: '2026-11-30',
      });
    });

    it('sends no framework field in the update input', async () => {
      setup();
      mockQueryWithFrameworks(['5', '7']);
      mockApollo.mutate.mockReturnValue(
        of({ data: { updatePiPeriod: makeGqlPi({ id: '7', code: 'PI-25.7' }) } }),
      );

      await service.update('7', input);

      const sent = mockApollo.mutate.mock.calls[0][0].variables.input;
      expect(sent).not.toHaveProperty('frameworkId');
      expect(sent).not.toHaveProperty('frameworkIds');
    });

    it('adds only the frameworks that are not on the PI yet', async () => {
      setup();
      mockQueryWithFrameworks(['5']);
      mockApollo.mutate.mockReturnValue(
        of({
          data: {
            updatePiPeriod: makeGqlPi({ id: '7' }),
            assignFrameworksToPiPeriod: { id: '7' },
          },
        }),
      );

      await service.update('7', input);

      expect(mockApollo.mutate).toHaveBeenCalledTimes(2);
      expect(mockApollo.mutate.mock.calls[1][0].variables).toEqual({
        input: { piPeriodId: 7, frameworkIds: [7] },
      });
    });

    it('removes the frameworks that were taken off the PI', async () => {
      setup();
      mockQueryWithFrameworks(['5', '7', '9']);
      mockApollo.mutate.mockReturnValue(
        of({
          data: {
            updatePiPeriod: makeGqlPi({ id: '7' }),
            removeFrameworkFromPiPeriod: { message: 'removed' },
          },
        }),
      );

      await service.update('7', input);

      expect(mockApollo.mutate).toHaveBeenCalledTimes(2);
      expect(mockApollo.mutate.mock.calls[1][0].variables).toEqual({
        piPeriodId: '7',
        frameworkId: '9',
      });
    });

    it('reports every framework the backend refused to remove', async () => {
      setup();
      mockQueryWithFrameworks(['5', '7', '9', '11']);
      const refusal = new CombinedGraphQLErrors({
        data: null,
        errors: [{ message: 'in use', extensions: { classification: 'BAD_REQUEST' } }],
      });
      mockApollo.mutate
        .mockReturnValueOnce(of({ data: { updatePiPeriod: makeGqlPi({ id: '7' }) } }))
        .mockReturnValue(throwError(() => refusal));

      const error = await service.update('7', input).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(FrameworkRemovalBlockedError);
      expect((error as FrameworkRemovalBlockedError).frameworkIds).toEqual(['9', '11']);
    });

    it('sends no framework mutation when the frameworks did not change', async () => {
      setup();
      mockQueryWithFrameworks(['5', '7']);
      mockApollo.mutate.mockReturnValue(of({ data: { updatePiPeriod: makeGqlPi({ id: '7' }) } }));

      await service.update('7', input);

      expect(mockApollo.mutate).toHaveBeenCalledTimes(1);
    });
  });

  describe('Operational Stability sync', () => {
    it('syncs the whole PI and returns each project result', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(
        of({ data: { syncOperationalStability: [{ id: '1', syncStatus: 'SUCCESS' }] } }),
      );

      const results = await service.syncOperationalStability('7');

      expect(mockApollo.mutate.mock.calls[0][0].variables).toEqual({ piPeriodId: '7' });
      expect(results).toEqual([{ id: '1', syncStatus: 'SUCCESS' }]);
    });

    describe('getStabilityMetrics()', () => {
      const metric = (id: string, over: Record<string, unknown> = {}) => ({
        operationalStability: {
          id: `m-${id}`,
          project: { id, name: `Project ${id}` },
          stabilityValue: 99,
          syncStatus: 'SUCCESS',
          errorMessage: null,
          lastSyncedAt: '2026-11-26T10:14:00',
          lastAttemptAt: '2026-11-26T10:14:00',
          heldValue: null,
          heldAt: null,
          ...over,
        },
      });

      it("returns each project's metric with its sync status and times", async () => {
        setup();
        mockApollo.query.mockReturnValueOnce(of({ data: metric('p-1') })).mockReturnValueOnce(
          of({
            data: metric('p-2', {
              syncStatus: 'FAILED',
              errorMessage: 'project not in the service mapping',
              lastSyncedAt: null,
            }),
          }),
        );

        const metrics = await service.getStabilityMetrics('7', ['p-1', 'p-2']);

        expect(metrics.map((m) => m.project.id)).toEqual(['p-1', 'p-2']);
        expect(metrics[1]).toMatchObject({
          syncStatus: 'FAILED',
          errorMessage: 'project not in the service mapping',
          lastSyncedAt: null,
        });
      });

      it('asks for each project of the PI without using the cache', async () => {
        setup();
        mockApollo.query.mockReturnValue(of({ data: metric('p-1') }));

        await service.getStabilityMetrics('7', ['p-1', 'p-2']);

        expect(mockApollo.query).toHaveBeenCalledTimes(2);
        expect(mockApollo.query.mock.calls[0][0].variables).toEqual({
          projectId: 'p-1',
          piPeriodId: '7',
        });
        expect(mockApollo.query.mock.calls[0][0].fetchPolicy).toBe('network-only');
      });

      it('leaves out a project that was never synced', async () => {
        setup();
        mockApollo.query.mockReturnValueOnce(of({ data: { operationalStability: null } }));
        expect(await service.getStabilityMetrics('7', ['p-1'])).toEqual([]);
      });

      it('leaves out a project that fails and keeps the others', async () => {
        setup();
        mockApollo.query
          .mockReturnValueOnce(throwError(() => new Error('network')))
          .mockReturnValueOnce(of({ data: metric('p-2') }));

        const metrics = await service.getStabilityMetrics('7', ['p-1', 'p-2']);

        expect(metrics.map((m) => m.project.id)).toEqual(['p-2']);
      });

      it('makes no request when there are no projects', async () => {
        setup();
        expect(await service.getStabilityMetrics('7', [])).toEqual([]);
        expect(mockApollo.query).not.toHaveBeenCalled();
      });
    });

    it('syncs one project of the PI', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(
        of({ data: { syncProjectOperationalStability: { id: '1', syncStatus: 'SUCCESS' } } }),
      );

      const result = await service.syncProjectOperationalStability('p-1', '7');

      expect(mockApollo.mutate.mock.calls[0][0].variables).toEqual({
        projectId: 'p-1',
        piPeriodId: '7',
      });
      expect(result.syncStatus).toBe('SUCCESS');
    });

    it('throws when the backend returns nothing for the project', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      await expect(service.syncProjectOperationalStability('p-1', '7')).rejects.toThrow();
    });
  });

  describe('addFrameworks()', () => {
    it('sends the PI and framework ids as numbers', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: { assignFrameworksToPiPeriod: { id: '7' } } }));

      await service.addFrameworks('7', ['12', '13']);

      expect(mockApollo.mutate.mock.calls[0][0].variables).toEqual({
        input: { piPeriodId: 7, frameworkIds: [12, 13] },
      });
    });

    it('does nothing when there are no frameworks to add', async () => {
      setup();

      await service.addFrameworks('7', []);

      expect(mockApollo.mutate).not.toHaveBeenCalled();
    });

    it('throws when the backend returns nothing', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      await expect(service.addFrameworks('7', ['12'])).rejects.toThrow(
        'Failed to assign the scoring frameworks to the PI.',
      );
    });
  });

  describe('removeFramework()', () => {
    it('sends the PI and framework ids', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(
        of({ data: { removeFrameworkFromPiPeriod: { message: 'removed' } } }),
      );

      await service.removeFramework('7', '12');

      expect(mockApollo.mutate.mock.calls[0][0].variables).toEqual({
        piPeriodId: '7',
        frameworkId: '12',
      });
    });

    it('throws when the backend returns nothing', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      await expect(service.removeFramework('7', '12')).rejects.toThrow(
        'Failed to remove the scoring framework from the PI.',
      );
    });

    it('turns a BAD_REQUEST refusal into FrameworkRemovalBlockedError and silences the global toast', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(
        throwError(
          () =>
            new CombinedGraphQLErrors({
              data: null,
              errors: [{ message: 'in use', extensions: { classification: 'BAD_REQUEST' } }],
            }),
        ),
      );

      const error = await service.removeFramework('7', '12').catch((e: unknown) => e);

      expect(error).toBeInstanceOf(FrameworkRemovalBlockedError);
      expect((error as FrameworkRemovalBlockedError).frameworkIds).toEqual(['12']);
      expect(mockApollo.mutate.mock.calls[0][0].context).toEqual({ silentBadRequest: true });
    });

    it('rethrows other failures unchanged', async () => {
      setup();
      const failure = new Error('network down');
      mockApollo.mutate.mockReturnValue(throwError(() => failure));

      await expect(service.removeFramework('7', '12')).rejects.toBe(failure);
    });
  });
  describe('unassignProjects()', () => {
    it('calls the unassign mutation without error', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: {} }));
      await expect(service.unassignProjects('pi-1', ['p-1'])).resolves.not.toThrow();
      expect(mockApollo.mutate).toHaveBeenCalledTimes(1);
    });
  });

  describe('assignProjects()', () => {
    it('calls the assign mutation without error', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: {} }));
      await expect(service.assignProjects('pi-1', ['p-1'])).resolves.not.toThrow();
      expect(mockApollo.mutate).toHaveBeenCalledTimes(1);
    });
  });

  describe('assignFrameworkToProjects()', () => {
    it('sends the framework, PI and every project id as numbers in one call', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(
        of({ data: { assignFrameworkToProjects: { message: 'done' } } }),
      );

      await service.assignFrameworkToProjects('7', '12', ['3', '4', '5']);

      expect(mockApollo.mutate).toHaveBeenCalledTimes(1);
      expect(mockApollo.mutate.mock.calls[0][0].variables).toEqual({
        input: { scoringFrameworkId: 12, piPeriodId: 7, projectIds: [3, 4, 5] },
      });
    });

    it('throws a wrapped error when the mutation fails', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(throwError(() => new Error('network down')));
      await expect(service.assignFrameworkToProjects('7', '12', ['3'])).rejects.toThrow(
        'Failed to assign the scoring framework to the projects.',
      );
    });

    describe('when the backend refuses', () => {
      const badRequest = (message: string) =>
        new CombinedGraphQLErrors({
          data: null,
          errors: [{ message, extensions: { classification: 'BAD_REQUEST' } }],
        });
      const SCORES_MESSAGE =
        'Cannot change framework for project 3, 5 in PI period 7: scores have already been submitted';

      it('does not send the force flag unless it is asked for', async () => {
        setup();
        mockApollo.mutate.mockReturnValue(
          of({ data: { assignFrameworkToProjects: { message: 'done' } } }),
        );

        await service.assignFrameworkToProjects('7', '12', ['3']);

        expect(mockApollo.mutate.mock.calls[0][0].variables.input).not.toHaveProperty('force');
      });

      it('sends force: true when the change is confirmed', async () => {
        setup();
        mockApollo.mutate.mockReturnValue(
          of({ data: { assignFrameworkToProjects: { message: 'done' } } }),
        );

        await service.assignFrameworkToProjects('7', '12', ['3', '5'], true);

        expect(mockApollo.mutate.mock.calls[0][0].variables).toEqual({
          input: { scoringFrameworkId: 12, piPeriodId: 7, projectIds: [3, 5], force: true },
        });
      });

      it('keeps the global error handler from also reporting a refusal', async () => {
        setup();
        mockApollo.mutate.mockReturnValue(
          of({ data: { assignFrameworkToProjects: { message: 'done' } } }),
        );

        await service.assignFrameworkToProjects('7', '12', ['3']);

        expect(mockApollo.mutate.mock.calls[0][0].context).toEqual({ silentBadRequest: true });
      });

      it('throws FrameworkChangeBlockedError, naming the projects, when scores were submitted', async () => {
        setup();
        mockApollo.mutate.mockReturnValue(throwError(() => badRequest(SCORES_MESSAGE)));

        const error = await service
          .assignFrameworkToProjects('7', '12', ['3', '5', '9'])
          .catch((e: unknown) => e);

        expect(error).toBeInstanceOf(FrameworkChangeBlockedError);
        expect((error as FrameworkChangeBlockedError).blockedProjectIds).toEqual(['3', '5']);
        expect((error as FrameworkChangeBlockedError).message).toBe(SCORES_MESSAGE);
      });

      it('still reports a blocked change when the projects cannot be read from the message', async () => {
        setup();
        mockApollo.mutate.mockReturnValue(
          throwError(() => badRequest('Scores have already been submitted for this PI')),
        );

        const error = await service
          .assignFrameworkToProjects('7', '12', ['3'])
          .catch((e: unknown) => e);

        expect(error).toBeInstanceOf(FrameworkChangeBlockedError);
        expect((error as FrameworkChangeBlockedError).blockedProjectIds).toEqual([]);
      });

      it('throws FrameworkAssignmentRefusedError with the backend message for another refusal', async () => {
        setup();
        mockApollo.mutate.mockReturnValue(
          throwError(() => badRequest('Scoring framework is not active')),
        );

        const error = await service
          .assignFrameworkToProjects('7', '12', ['3'])
          .catch((e: unknown) => e);

        expect(error).toBeInstanceOf(FrameworkAssignmentRefusedError);
        expect(error).not.toBeInstanceOf(FrameworkChangeBlockedError);
        expect((error as Error).message).toBe('Scoring framework is not active');
      });

      it('keeps the generic error for a GraphQL error that is not a refusal', async () => {
        setup();
        mockApollo.mutate.mockReturnValue(
          throwError(
            () =>
              new CombinedGraphQLErrors({
                data: null,
                errors: [{ message: 'Forbidden', extensions: { classification: 'FORBIDDEN' } }],
              }),
          ),
        );

        const error = await service
          .assignFrameworkToProjects('7', '12', ['3'])
          .catch((e: unknown) => e);

        expect(error).not.toBeInstanceOf(FrameworkAssignmentRefusedError);
        expect((error as Error).message).toBe(
          'Failed to assign the scoring framework to the projects.',
        );
      });
    });
  });

  describe('submitProjectPiObjectiveScores()', () => {
    it('calls the mutation without error', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: {} }));
      await expect(
        service.submitProjectPiObjectiveScores('p-1', 'pi-1', [
          { objective: '', businessValueRank: 5, achievementScore: 80 },
        ]),
      ).resolves.not.toThrow();
    });

    it('throws a wrapped error when the mutation fails', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(throwError(() => new Error('network down')));
      await expect(
        service.submitProjectPiObjectiveScores('p-1', 'pi-1', [
          { objective: '', businessValueRank: 5, achievementScore: 80 },
        ]),
      ).rejects.toThrow('Failed to submit PI objective scores.');
    });
  });

  describe('loadJustEndedPi()', () => {
    it('sets and returns the just-ended PI when present', async () => {
      const gqlPi = makeGqlPi({ id: '7', code: 'PI-24.4' });
      setup();
      mockApollo.query.mockReturnValue(of({ data: { justEndedPi: gqlPi } }));

      const result = await service.loadJustEndedPi();

      expect(result?.id).toBe('7');
      expect(service.justEndedPi()?.id).toBe('7');
    });

    it('sets justEndedPi to null when data has no justEndedPi', async () => {
      setup();
      mockApollo.query.mockReturnValue(of({ data: {} }));

      const result = await service.loadJustEndedPi();

      expect(result).toBeNull();
      expect(service.justEndedPi()).toBeNull();
    });

    it('returns null and resets signal when the query errors', async () => {
      setup();
      mockApollo.query.mockReturnValue(throwError(() => new Error('boom')));
      service.justEndedPi.set(makeGqlPi() as never);

      const result = await service.loadJustEndedPi();

      expect(result).toBeNull();
      expect(service.justEndedPi()).toBeNull();
    });
  });

  describe('load() parameters and error handling', () => {
    it('passes provided name, status and page to the query variables', async () => {
      setup();
      await service.load({ name: 'PI-25', status: 'ONGOING' as never, page: 3 });

      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: {
            input: {
              name: 'PI-25',
              status: 'ONGOING',
              page: { page: 2, pageSize: 1000, sortBy: 'startDate', sortDirection: 'DESC' },
            },
          },
        }),
      );
    });

    it('sets loading to false even when the query throws', async () => {
      setup();
      mockApollo.query.mockReturnValue(throwError(() => new Error('network error')));

      await expect(service.load()).rejects.toThrow('network error');

      expect(service.loading()).toBe(false);
      expect(service.piPeriods()).toHaveLength(0);
    });
  });

  describe('finalize()', () => {
    it('updates the matching PI with the finalized data', async () => {
      const gqlPi = makeGqlPi({ id: '1', status: 'ONGOING' });
      setup({ piPeriods: { content: [gqlPi], meta: defaultMeta } });
      await service.load();

      const finalizedPi = makeGqlPi({ id: '1', status: 'ENDED' });
      mockApollo.mutate.mockReturnValue(of({ data: { finalizePiPeriod: finalizedPi } }));

      await service.finalize('1');

      expect(service.piPeriods()[0]?.status).toBe('ENDED');
    });

    it('throws when the mutation returns no data', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: null }));

      await expect(service.finalize('1')).rejects.toThrow('Failed to finalize PI period.');
    });

    it('leaves non-matching PIs in the list unchanged', async () => {
      const pi1 = makeGqlPi({ id: '1', status: 'ONGOING' });
      const pi2 = makeGqlPi({ id: '2', code: 'PI-25.2', status: 'ONGOING' });
      setup({ piPeriods: { content: [pi1, pi2], meta: defaultMeta } });
      await service.load();

      const finalizedPi = makeGqlPi({ id: '1', status: 'ENDED' });
      mockApollo.mutate.mockReturnValue(of({ data: { finalizePiPeriod: finalizedPi } }));

      await service.finalize('1');

      expect(service.piPeriods()[1]?.id).toBe('2');
      expect(service.piPeriods()[1]?.status).toBe('ONGOING');
    });
  });

  describe('delete() with unmatched id', () => {
    it('leaves list unchanged when id does not match any PI', async () => {
      const pi1 = makeGqlPi({ id: '1' });
      setup({ piPeriods: { content: [pi1], meta: defaultMeta } });
      await service.load();

      mockApollo.mutate.mockReturnValue(of({ data: { deletePiPeriod: { message: 'ok' } } }));

      await service.delete('999');

      expect(service.piPeriods()).toHaveLength(1);
    });
  });

  describe('unassignProjects() error handling', () => {
    it('throws a wrapped error when the mutation fails', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(throwError(() => new Error('network down')));
      await expect(service.unassignProjects('pi-1', ['p-1'])).rejects.toThrow(
        'Failed to unassign projects from PI.',
      );
    });
  });

  describe('assignProjects() error handling', () => {
    it('throws a wrapped error when the mutation fails', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(throwError(() => new Error('network down')));
      await expect(service.assignProjects('pi-1', ['p-1'])).rejects.toThrow(
        'Failed to assign projects to PI.',
      );
    });
  });

  describe('getProjectPiObjectives()', () => {
    it('returns the content array when data is present', async () => {
      setup();
      const objectives = [{ id: 'o-1', objective: 'Improve quality' }];
      mockApollo.query.mockReturnValue(
        of({ data: { projectPiObjectives: { content: objectives } } }),
      );

      const result = await service.getProjectPiObjectives('p-1', 'pi-1');

      expect(result).toEqual(objectives);
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: {
            input: {
              filter: { projectId: 'p-1', periodId: 'pi-1' },
              page: { page: 0, pageSize: 100, sortBy: 'createdAt', sortDirection: 'DESC' },
            },
          },
        }),
      );
    });

    it('returns an empty array when data is null', async () => {
      setup();
      mockApollo.query.mockReturnValue(of({ data: null }));

      const result = await service.getProjectPiObjectives('p-1', 'pi-1');

      expect(result).toEqual([]);
    });
  });

  describe('deletePiObjectiveScore()', () => {
    it('calls the delete mutation with the given id', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(
        of({ data: { deletePiObjectiveScore: { message: 'ok' } } }),
      );

      await expect(service.deletePiObjectiveScore('score-1')).resolves.not.toThrow();
      expect(mockApollo.mutate).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { id: 'score-1' } }),
      );
    });
  });

  describe('computeTargetAchievement()', () => {
    it('calls the finalize project scores mutation', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: {} }));

      await expect(service.computeTargetAchievement('p-1', 'pi-1')).resolves.not.toThrow();
      expect(mockApollo.mutate).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { projectId: 'p-1', piPeriodId: 'pi-1' } }),
      );
    });
  });

  describe('computePiTargetAchievement()', () => {
    it('calls the finalize all project scores mutation', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: {} }));

      await expect(service.computePiTargetAchievement('pi-1')).resolves.not.toThrow();
      expect(mockApollo.mutate).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { piPeriodId: 'pi-1' } }),
      );
    });
  });

  describe('getPiTargetAchievementExportData()', () => {
    it('returns export data when present', async () => {
      setup();
      const exportData = { rows: [], columns: [] };
      mockApollo.query.mockReturnValue(
        of({ data: { getPiTargetAchievementExportData: exportData } }),
      );

      const result = await service.getPiTargetAchievementExportData('pi-1');

      expect(result).toEqual(exportData);
    });

    it('throws when data is null', async () => {
      setup();
      mockApollo.query.mockReturnValue(of({ data: { getPiTargetAchievementExportData: null } }));

      await expect(service.getPiTargetAchievementExportData('pi-1')).rejects.toThrow(
        'Export data not found.',
      );
    });
  });

  describe('submitProjectMetricScores()', () => {
    it('calls the mutation with periodId and input payload', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: {} }));

      const scores = [{ metricId: 'm-1', score: 90 }];
      await expect(
        service.submitProjectMetricScores('pi-1', 'p-1', scores as never),
      ).resolves.not.toThrow();

      expect(mockApollo.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: { periodId: 'pi-1', input: { projectId: 'p-1', scores } },
        }),
      );
    });
  });

  describe('submitBatchProjectMetricScores()', () => {
    it('returns the batch import result', async () => {
      setup();
      const importResult = { successCount: 2, failureCount: 0, errors: [] };
      mockApollo.mutate.mockReturnValue(
        of({ data: { submitBatchProjectMetricScores: importResult } }),
      );

      const result = await service.submitBatchProjectMetricScores('pi-1', [
        { projectId: 'p-1', scores: [] },
      ]);

      expect(result).toEqual(importResult);
    });

    it('passes fileUploadMetadata and force flag through to variables', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(
        of({ data: { submitBatchProjectMetricScores: { successCount: 0, failureCount: 0 } } }),
      );
      const fileUploadMetadata = { fileName: 'scores.csv', fileSize: 100 } as never;

      await service.submitBatchProjectMetricScores(
        'pi-1',
        [{ projectId: 'p-1', scores: [] }],
        fileUploadMetadata,
        true,
      );

      expect(mockApollo.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: {
            periodId: 'pi-1',
            inputs: [{ projectId: 'p-1', scores: [] }],
            fileUploadMetadata,
            force: true,
          },
        }),
      );
    });
  });

  describe('submitBatchProjectPiObjectiveScores()', () => {
    it('returns the batch import result', async () => {
      setup();
      const importResult = { successCount: 1, failureCount: 1, errors: [] };
      mockApollo.mutate.mockReturnValue(
        of({ data: { submitBatchProjectPiObjectiveScores: importResult } }),
      );

      const result = await service.submitBatchProjectPiObjectiveScores([
        { projectId: 'p-1', piPeriodId: 'pi-1', objectives: [] },
      ]);

      expect(result).toEqual(importResult);
    });

    it('passes fileUploadMetadata and force flag through to variables', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(
        of({ data: { submitBatchProjectPiObjectiveScores: { successCount: 0, failureCount: 0 } } }),
      );
      const fileUploadMetadata = { fileName: 'objectives.csv', fileSize: 200 } as never;

      await service.submitBatchProjectPiObjectiveScores(
        [{ projectId: 'p-1', piPeriodId: 'pi-1', objectives: [] }],
        fileUploadMetadata,
        false,
      );

      expect(mockApollo.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: {
            inputs: [{ projectId: 'p-1', piPeriodId: 'pi-1', objectives: [] }],
            fileUploadMetadata,
            force: false,
          },
        }),
      );
    });
  });
});
