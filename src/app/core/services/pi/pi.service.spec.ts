import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { ToastService } from '@core/services/toast/toast.service';
import { PiService } from './pi.service';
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
        scoringFrameworkId: '5',
      };

      await service.create(input);

      expect(service.piPeriods()).toHaveLength(1);
      expect(service.piPeriods()[0]?.id).toBe('99');
    });

    it('throws when startDate is missing', async () => {
      setup();

      const input: CreatePiInput = {
        code: 'PI-25.2',
        startDate: null,
        endDate: new Date('2025-06-30'),
        scoringFrameworkId: '5',
      };

      await expect(service.create(input)).rejects.toThrow('Start and end dates are required.');
    });

    it('throws when endDate is missing', async () => {
      setup();

      const input: CreatePiInput = {
        code: 'PI-25.2',
        startDate: new Date('2025-04-01'),
        endDate: null,
        scoringFrameworkId: '5',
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
        scoringFrameworkId: '5',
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
      const result = await service.getProjectScores('pi-1');
      expect(result.metricColumns).toContain('Quality');
    });

    it('throws when data is null', async () => {
      setup();
      mockApollo.query.mockReturnValue(
        of({ data: { getProjectScoresWithTargetAchievement: null } }),
      );
      await expect(service.getProjectScores('pi-1')).rejects.toThrow('Project scores not found.');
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
