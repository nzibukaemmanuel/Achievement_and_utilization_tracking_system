import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { CombinedGraphQLErrors } from '@apollo/client';
import { AssignmentNotFoundError, ProjectsService } from './projects.service';
import { ToastService } from '@core/services/toast/toast.service';

const makeRaw = (overrides: Record<string, unknown> = {}) => ({
  id: 'p-1',
  name: 'Test Project',
  clientName: 'ACME',
  type: 'EXTERNAL',
  status: 'ACTIVE',
  ...overrides,
});

const makeQueryResult = (content: unknown[] = []) =>
  of({ data: { projects: { content, meta: { totalElements: content.length, totalPages: 1 } } } });

describe('ProjectsService', () => {
  let svc: ProjectsService;
  let mockApollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };
  let mockToast: { error: ReturnType<typeof vi.fn>; success: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockApollo = {
      query: vi.fn().mockReturnValue(makeQueryResult()),
      mutate: vi.fn().mockReturnValue(of({ data: {} })),
    };
    mockToast = { error: vi.fn(), success: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        ProjectsService,
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    svc = TestBed.inject(ProjectsService);
  });

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('starts with no projects', () => {
    expect(svc.projects()).toHaveLength(0);
  });

  it('starts not loading', () => {
    expect(svc.loading()).toBe(false);
  });

  it('starts with empty searchQuery', () => {
    expect(svc.searchQuery()).toBe('');
  });

  it('starts with empty typeFilter', () => {
    expect(svc.typeFilter()).toBe('');
  });

  describe('load()', () => {
    it('populates projects from the query result', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw()]));
      await svc.load();
      expect(svc.projects()).toHaveLength(1);
      expect(svc.projects()[0].name).toBe('Test Project');
    });

    it('sets loading to false after success', async () => {
      await svc.load();
      expect(svc.loading()).toBe(false);
    });

    it('sets loading to false after failure', async () => {
      mockApollo.query.mockImplementation(() => {
        throw new Error('err');
      });
      await expect(svc.load()).rejects.toThrow('err');
      expect(svc.loading()).toBe(false);
    });

    it('does nothing when data is null', async () => {
      mockApollo.query.mockReturnValue(of({ data: null }));
      await svc.load();
      expect(svc.projects()).toHaveLength(0);
    });

    it('passes type as uppercase in the query variables', async () => {
      await svc.load('external');
      const calledVars = mockApollo.query.mock.calls[0][0].variables;
      expect(calledVars.input.type).toBe('EXTERNAL');
    });

    it('omits type from variables when not provided', async () => {
      await svc.load();
      const calledVars = mockApollo.query.mock.calls[0][0].variables;
      expect(calledVars.input.type).toBeUndefined();
    });
  });

  describe('mapProject()', () => {
    it('maps EXTERNAL type to External', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ type: 'EXTERNAL' })]));
      await svc.load();
      expect(svc.projects()[0].type).toBe('External');
    });

    it('maps non-EXTERNAL type to Internal', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ type: 'INTERNAL' })]));
      await svc.load();
      expect(svc.projects()[0].type).toBe('Internal');
    });

    it.each([
      ['ACTIVE', 'Active'],
      ['Active', 'Active'],
      ['INACTIVE', 'Inactive'],
    ])('maps %s status to %s', async (status, expected) => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ status })]));
      await svc.load();
      expect(svc.projects()[0].status).toBe(expected);
    });

    it('maps null clientName to undefined', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ clientName: null })]));
      await svc.load();
      expect(svc.projects()[0].clientName).toBeUndefined();
    });

    it('passes through startDate and endDate', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw({ startDate: '2025-12-01', endDate: '2025-12-31' })]),
      );
      await svc.load();
      expect(svc.projects()[0].startDate).toBe('2025-12-01');
      expect(svc.projects()[0].endDate).toBe('2025-12-31');
    });

    it('maps null startDate and endDate to undefined', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw({ startDate: null, endDate: null })]),
      );
      await svc.load();
      expect(svc.projects()[0].startDate).toBeUndefined();
      expect(svc.projects()[0].endDate).toBeUndefined();
    });
  });

  describe('loadByPiPeriod()', () => {
    it('loads projects for a given PI period', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw()]));
      await svc.loadByPiPeriod('pi-123');
      expect(svc.projects()).toHaveLength(1);
    });

    it('keeps the framework each project is scored with in the PI', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw({ framework: { id: 'fw-2', name: 'Advanced' } })]),
      );
      await svc.loadByPiPeriod('pi-123');
      expect(svc.projects()[0].framework).toEqual({ id: 'fw-2', name: 'Advanced' });
    });

    it('has no framework for a project that has none', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw()]));
      await svc.loadByPiPeriod('pi-123');
      expect(svc.projects()[0].framework).toBeNull();
    });

    it('uses network-only fetch policy', async () => {
      await svc.loadByPiPeriod('pi-123');
      const opts = mockApollo.query.mock.calls[0][0];
      expect(opts.fetchPolicy).toBe('network-only');
    });

    it('passes periodId in the filter variable', async () => {
      await svc.loadByPiPeriod('pi-999');
      const vars = mockApollo.query.mock.calls[0][0].variables;
      expect(vars.input.filter.periodId).toBe('pi-999');
    });

    it('sets loading to false after success', async () => {
      await svc.loadByPiPeriod('pi-1');
      expect(svc.loading()).toBe(false);
    });

    it('does nothing when data is null', async () => {
      mockApollo.query.mockReturnValue(of({ data: null }));
      await svc.loadByPiPeriod('pi-1');
      expect(svc.projects()).toHaveLength(0);
    });
  });

  describe('getAllProjects()', () => {
    it('returns mapped projects', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw()]));
      const result = await svc.getAllProjects();
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('p-1');
    });

    it('returns empty array when data is null', async () => {
      mockApollo.query.mockReturnValue(of({ data: null }));
      const result = await svc.getAllProjects();
      expect(result).toEqual([]);
    });
  });

  describe('syncResources()', () => {
    it('calls load after a successful sync', async () => {
      await svc.syncResources();
      expect(mockApollo.query).toHaveBeenCalled();
    });

    it('shows success toast after syncing', async () => {
      await svc.syncResources();
      expect(mockToast.success).toHaveBeenCalledWith('Resources synced successfully.');
    });

    it('sets loading to false after sync', async () => {
      await svc.syncResources();
      expect(svc.loading()).toBe(false);
    });

    it('sets syncing while the sync is in flight and clears it afterwards', async () => {
      const subject = new Subject<{ data: object }>();
      mockApollo.mutate.mockReturnValue(subject);
      const pending = svc.syncResources();
      expect(svc.syncing()).toBe(true);
      subject.next({ data: {} });
      subject.complete();
      await pending;
      expect(svc.syncing()).toBe(false);
    });

    it('clears syncing when the sync fails', async () => {
      mockApollo.mutate.mockReturnValue(throwError(() => new Error('boom')));
      await expect(svc.syncResources()).rejects.toThrow('boom');
      expect(svc.syncing()).toBe(false);
    });

    it('ignores a second sync while one is already running', async () => {
      const subject = new Subject<{ data: object }>();
      mockApollo.mutate.mockReturnValue(subject);
      const first = svc.syncResources();
      await svc.syncResources();
      expect(mockApollo.mutate).toHaveBeenCalledTimes(1);
      subject.next({ data: {} });
      subject.complete();
      await first;
    });
  });

  describe('onSearch()', () => {
    it('updates searchQuery', () => {
      svc.onSearch('apollo');
      expect(svc.searchQuery()).toBe('apollo');
    });

    it('filters the currently loaded table page by name', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw({ name: 'Alpha' }), makeRaw({ id: 'p-2', name: 'Beta' })]),
      );
      await svc.loadTablePage();
      svc.onSearch('alpha');
      expect(svc.filteredProjects().every((p) => p.name.toLowerCase().includes('alpha'))).toBe(
        true,
      );
    });
  });

  describe('onTypeFilter()', () => {
    it('updates typeFilter and resets currentPage', () => {
      svc.onTypeFilter('External');
      expect(svc.typeFilter()).toBe('External');
      expect(svc.currentPage()).toBe(1);
    });

    it('reloads the table with the filter value', async () => {
      await svc.onTypeFilter('External');
      const lastCall = mockApollo.query.mock.calls[mockApollo.query.mock.calls.length - 1][0];
      expect(lastCall.variables.input.type).toBe('EXTERNAL');
    });
  });

  describe('onDateFromFilter() / onDateToFilter()', () => {
    it('updates dateFromFilter and dateToFilter', () => {
      const from = new Date(2025, 11, 1);
      const to = new Date(2025, 11, 31);
      svc.onDateFromFilter(from);
      svc.onDateToFilter(to);
      expect(svc.dateFromFilter()).toBe(from);
      expect(svc.dateToFilter()).toBe(to);
    });

    it('keeps only projects whose date range falls within the filter', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([
          makeRaw({ id: 'p-1', startDate: '2025-12-01', endDate: '2025-12-31' }),
          makeRaw({ id: 'p-2', startDate: '2025-01-01', endDate: '2025-01-31' }),
        ]),
      );
      await svc.loadTablePage();
      svc.onDateFromFilter(new Date(2025, 11, 1));
      svc.onDateToFilter(new Date(2025, 11, 31));
      const ids = svc.filteredProjects().map((p) => p.id);
      expect(ids).toEqual(['p-1']);
    });

    it('excludes projects with no start/end date once a filter is set', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw({ startDate: null, endDate: null })]),
      );
      await svc.loadTablePage();
      svc.onDateFromFilter(new Date(2025, 11, 1));
      expect(svc.filteredProjects()).toHaveLength(0);
    });
  });

  describe('loadTablePage()', () => {
    it('populates tableRows and tableMeta from the query result', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw()]));
      await svc.loadTablePage();
      expect(svc.tableRows()).toHaveLength(1);
      expect(svc.tableMeta().totalElements).toBe(1);
    });
  });

  describe('goToPage / nextPage / prevPage', () => {
    const twelve = () =>
      Array.from({ length: 12 }, (_, i) =>
        makeRaw({ id: `p-${i}`, name: `Project ${String(i).padStart(2, '0')}` }),
      );

    it('goToPage shows that page of the loaded projects without another request', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult(twelve()));
      await svc.loadTablePage();
      mockApollo.query.mockClear();
      svc.goToPage(2);
      expect(svc.currentPage()).toBe(2);
      expect(svc.tableRows().map((p) => p.id)).toEqual(['p-10', 'p-11']);
      expect(mockApollo.query).not.toHaveBeenCalled();
    });

    it('keeps an edited project on its page, whatever order the backend returns', async () => {
      const raws = twelve();
      mockApollo.query.mockReturnValue(makeQueryResult(raws));
      await svc.loadTablePage();
      // The backend lists the most recently updated first, so an edit moves it to the front.
      const edited = raws[11];
      mockApollo.query.mockReturnValue(
        makeQueryResult([edited, ...raws.filter((p) => p !== edited)]),
      );
      await svc.loadTablePage();
      svc.goToPage(2);
      expect(svc.tableRows().map((p) => p.id)).toEqual(['p-10', 'p-11']);
    });

    it('prevPage does not go below page 1', () => {
      svc.prevPage();
      expect(svc.currentPage()).toBe(1);
    });
  });

  describe('getFrameworkAssignments()', () => {
    const row = (
      id: string,
      assignedBy: { fullName: string } | null = { fullName: 'Ama Mensah' },
    ) => ({
      id,
      assignedAt: '2025-02-03T10:00:00',
      endedAt: null,
      isCurrent: true,
      piPeriod: { id: '7' },
      scoringFramework: { id: '3' },
      assignedBy,
    });
    const historyPage = (content: unknown[]) =>
      of({ data: { projectScoringFrameworkHistory: { content, meta: { totalPages: 1 } } } });

    it("maps the project's assignment history to events", async () => {
      mockApollo.query.mockReturnValue(historyPage([row('a1')]));

      const events = await svc.getFrameworkAssignments('1');

      expect(events).toEqual([
        {
          id: 'a1',
          piPeriodId: '7',
          frameworkId: '3',
          assignedBy: 'Ama Mensah',
          assignedAt: '2025-02-03T10:00:00',
          endedAt: null,
          isCurrent: true,
        },
      ]);
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({ variables: expect.objectContaining({ projectId: '1' }) }),
      );
    });

    it('credits an assignment with no recorded user to the system', async () => {
      mockApollo.query.mockReturnValue(historyPage([row('a1', null)]));

      const events = await svc.getFrameworkAssignments('1');

      expect(events[0].assignedBy).toBe('System');
    });

    it('is empty when the history cannot be read', async () => {
      mockApollo.query.mockReturnValue(throwError(() => new Error('Forbidden')));

      await expect(svc.getFrameworkAssignments('1')).resolves.toEqual([]);
    });
  });

  describe('getReplacedFrameworkScores()', () => {
    const snapshot = (id: string, replacedAt: string, overrides: Record<string, unknown> = {}) => ({
      id,
      projectId: '1',
      scoringFrameworkId: 'fw-old',
      scoringFrameworkName: 'Old Framework',
      taScore: 91.2,
      computedAt: '2026-11-02T10:00:00',
      replacedAt,
      metricScores: [{ id: 'm1', name: 'Quality', weight: 0.6, achievedScore: 88 }],
      ...overrides,
    });
    const history = (rows: unknown[]) => of({ data: { frameworkScoreHistory: rows } });

    it('maps a snapshot to the scores the project had before the replacement', async () => {
      mockApollo.query.mockReturnValue(history([snapshot('s1', '2026-11-02T12:00:00')]));

      const result = await svc.getReplacedFrameworkScores('1', ['pi-1']);

      expect(result).toEqual([
        {
          id: 's1',
          piPeriodId: 'pi-1',
          frameworkId: 'fw-old',
          frameworkName: 'Old Framework',
          replacedAt: '2026-11-02T12:00:00',
          scores: {
            metrics: [{ id: 'm1', name: 'Quality', weight: 0.6, achievedScore: 88 }],
            targetAchievement: 91.2,
            targetComputedAt: '2026-11-02T10:00:00',
          },
        },
      ]);
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { piPeriodId: 'pi-1', projectId: '1' } }),
      );
    });

    it('keeps a Target Achievement that was never computed empty', async () => {
      mockApollo.query.mockReturnValue(
        history([snapshot('s1', '2026-11-02T12:00:00', { taScore: null, computedAt: null })]),
      );

      const [first] = await svc.getReplacedFrameworkScores('1', ['pi-1']);

      expect(first.scores.targetAchievement).toBeNull();
      expect(first.scores.targetComputedAt).toBeNull();
    });

    it('asks once per PI and lists the newest replacement first', async () => {
      mockApollo.query
        .mockReturnValueOnce(history([snapshot('s1', '2026-10-01T09:00:00')]))
        .mockReturnValueOnce(history([snapshot('s2', '2026-11-02T12:00:00')]));

      const result = await svc.getReplacedFrameworkScores('1', ['pi-1', 'pi-2']);

      expect(mockApollo.query).toHaveBeenCalledTimes(2);
      expect(result.map((s) => s.id)).toEqual(['s2', 's1']);
    });

    it('skips a PI whose history cannot be read', async () => {
      mockApollo.query
        .mockReturnValueOnce(throwError(() => new Error('Forbidden')))
        .mockReturnValueOnce(history([snapshot('s2', '2026-11-02T12:00:00')]));

      const result = await svc.getReplacedFrameworkScores('1', ['pi-1', 'pi-2']);

      expect(result.map((s) => s.id)).toEqual(['s2']);
    });
  });

  describe('getAssignmentScores()', () => {
    const details = (overrides: Record<string, unknown> = {}) =>
      of({
        data: {
          projectFrameworkAssignmentDetails: {
            metrics: [
              { id: 'm1', name: 'Quality', weight: 0.6, achievedScore: 4 },
              { id: 'm2', name: 'Delivery', weight: 0.4, achievedScore: 3 },
            ],
            targetAchievement: { taScore: 3.6, computedAt: '2025-12-01T10:00:00' },
            ...overrides,
          },
        },
      });

    it('reads the metrics, scores and Target Achievement in one query', async () => {
      mockApollo.query.mockReturnValue(details());

      const result = await svc.getAssignmentScores('1', 'pi-1', 'fw-1');

      expect(result).toEqual({
        metrics: [
          { id: 'm1', name: 'Quality', weight: 0.6, achievedScore: 4 },
          { id: 'm2', name: 'Delivery', weight: 0.4, achievedScore: 3 },
        ],
        targetAchievement: 3.6,
        targetComputedAt: '2025-12-01T10:00:00',
      });
      expect(mockApollo.query).toHaveBeenCalledTimes(1);
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: { projectId: '1', piPeriodId: 'pi-1', frameworkId: 'fw-1' },
        }),
      );
    });

    it('leaves an unscored metric and a missing Target Achievement empty', async () => {
      mockApollo.query.mockReturnValue(
        details({
          metrics: [{ id: 'm1', name: 'Quality', weight: 1, achievedScore: null }],
          targetAchievement: null,
        }),
      );

      const result = await svc.getAssignmentScores('1', 'pi-1', 'fw-1');

      expect(result.metrics.map((m) => m.achievedScore)).toEqual([null]);
      expect(result.targetAchievement).toBeNull();
      expect(result.targetComputedAt).toBeNull();
    });

    it('reads the snapshot scores of a replaced framework, which has no assignment', async () => {
      mockApollo.query.mockReturnValue(details({ assignment: null }));

      const result = await svc.getAssignmentScores('1', 'pi-1', 'fw-1');

      expect(result.metrics.map((m) => m.achievedScore)).toEqual([4, 3]);
      expect(result.targetAchievement).toBe(3.6);
      expect(result.targetComputedAt).toBe('2025-12-01T10:00:00');
    });

    it('rejects when the query fails', async () => {
      mockApollo.query.mockReturnValue(throwError(() => new Error('Forbidden')));

      await expect(svc.getAssignmentScores('1', 'pi-1', 'fw-1')).rejects.toThrow('Forbidden');
    });

    it('rejects with AssignmentNotFoundError when the backend does not know the assignment', async () => {
      mockApollo.query.mockReturnValue(
        throwError(
          () =>
            new CombinedGraphQLErrors({
              data: null,
              errors: [
                {
                  message: 'Project 1 is not in PI period 2',
                  extensions: { classification: 'NOT_FOUND' },
                },
              ],
            }),
        ),
      );

      await expect(svc.getAssignmentScores('1', 'pi-1', 'fw-1')).rejects.toBeInstanceOf(
        AssignmentNotFoundError,
      );
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({ context: { silentNotFound: true } }),
      );
    });

    it('rejects with the original error for any other GraphQL error', async () => {
      const forbidden = new CombinedGraphQLErrors({
        data: null,
        errors: [{ message: 'Forbidden', extensions: { classification: 'FORBIDDEN' } }],
      });
      mockApollo.query.mockReturnValue(throwError(() => forbidden));

      await expect(svc.getAssignmentScores('1', 'pi-1', 'fw-1')).rejects.toBe(forbidden);
    });
  });

  describe('loadProjectDetail()', () => {
    const makeDetailResult = (overrides: Record<string, unknown> = {}) =>
      of({
        data: {
          project: {
            ...makeRaw(),
            piPeriods: [{ id: 'pi-1', code: 'PI-2024-Q1', status: 'ONGOING' }],
            ...overrides,
          },
        },
      });

    it('adds the project into the projects list', async () => {
      mockApollo.query.mockReturnValueOnce(makeDetailResult());
      await svc.loadProjectDetail('p-1');
      expect(svc.projects()).toHaveLength(1);
      expect(svc.projects()[0].id).toBe('p-1');
    });

    it('updates an existing project in place rather than duplicating it', async () => {
      mockApollo.query.mockReturnValueOnce(makeQueryResult([makeRaw({ name: 'Old Name' })]));
      await svc.load();
      mockApollo.query.mockReturnValueOnce(makeDetailResult({ name: 'New Name' }));
      await svc.loadProjectDetail('p-1');
      expect(svc.projects()).toHaveLength(1);
      expect(svc.projects()[0].name).toBe('New Name');
    });

    describe('active framework', () => {
      it('is the framework scoring the project in its ongoing PI', async () => {
        mockApollo.query
          .mockReturnValueOnce(makeDetailResult())
          .mockReturnValueOnce(
            makeQueryResult([makeRaw({ framework: { id: 'fw-1', name: 'Standard' } })]),
          );

        await svc.loadProjectDetail('p-1');

        expect(svc.activeFramework()).toEqual({ id: 'fw-1', name: 'Standard' });
      });

      it('asks for the project in the ongoing PI only', async () => {
        mockApollo.query.mockReturnValueOnce(
          makeDetailResult({
            piPeriods: [
              { id: 'pi-0', code: 'PI-2023-Q4', status: 'COMPLETED' },
              { id: 'pi-1', code: 'PI-2024-Q1', status: 'ONGOING' },
            ],
          }),
        );

        await svc.loadProjectDetail('p-1');

        const vars = mockApollo.query.mock.calls[1][0].variables;
        expect(vars.input.filter).toEqual({ projectId: 'p-1', periodId: 'pi-1' });
      });

      it('is null, without asking, when the project has no ongoing PI', async () => {
        mockApollo.query.mockReturnValueOnce(
          makeDetailResult({
            piPeriods: [{ id: 'pi-0', code: 'PI-2023-Q4', status: 'COMPLETED' }],
          }),
        );

        await svc.loadProjectDetail('p-1');

        expect(svc.activeFramework()).toBeNull();
        expect(mockApollo.query).toHaveBeenCalledTimes(1);
      });

      it('is null when the project has no framework in the ongoing PI', async () => {
        mockApollo.query.mockReturnValueOnce(makeDetailResult());

        await svc.loadProjectDetail('p-1');

        expect(svc.activeFramework()).toBeNull();
      });

      it('is null, and the page still loads, when the framework cannot be read', async () => {
        mockApollo.query
          .mockReturnValueOnce(makeDetailResult())
          .mockReturnValueOnce(throwError(() => new Error('nope')));

        await svc.loadProjectDetail('p-1');

        expect(svc.activeFramework()).toBeNull();
        expect(svc.piHistory()).toHaveLength(1);
      });
    });

    it('sets piHistory from the piPeriods on the response', async () => {
      mockApollo.query.mockReturnValueOnce(makeDetailResult());
      await svc.loadProjectDetail('p-1');
      expect(svc.piHistory()).toEqual([{ id: 'pi-1', code: 'PI-2024-Q1', status: 'ONGOING' }]);
    });

    it('does nothing when the project is not found', async () => {
      mockApollo.query.mockReturnValueOnce(of({ data: { project: null } }));
      await svc.loadProjectDetail('missing');
      expect(svc.projects()).toHaveLength(0);
      expect(svc.piHistory()).toEqual([]);
    });

    it('sets loading and piHistoryLoading to false after completing', async () => {
      mockApollo.query.mockReturnValueOnce(makeDetailResult());
      await svc.loadProjectDetail('p-1');
      expect(svc.loading()).toBe(false);
      expect(svc.piHistoryLoading()).toBe(false);
    });

    it('sets loading and piHistoryLoading to false when the query fails', async () => {
      mockApollo.query.mockImplementation(() => {
        throw new Error('err');
      });
      await expect(svc.loadProjectDetail('p-1')).rejects.toThrow('err');
      expect(svc.loading()).toBe(false);
      expect(svc.piHistoryLoading()).toBe(false);
    });
  });

  describe('openProjectDetail() / closeProjectDetail()', () => {
    it('sets selectedProject', () => {
      const project = makeRaw() as never;
      svc.openProjectDetail(project);
      expect(svc.selectedProject()).toBe(project);
    });

    it('closeProjectDetail sets selectedProject to null', () => {
      svc.openProjectDetail(makeRaw() as never);
      svc.closeProjectDetail();
      expect(svc.selectedProject()).toBeNull();
    });
  });

  describe('filteredProjects', () => {
    it('returns all projects when search is empty', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw(), makeRaw({ id: 'p-2', name: 'Other' })]),
      );
      await svc.loadTablePage();
      expect(svc.filteredProjects()).toHaveLength(2);
    });

    it('filters by case-insensitive name match', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw({ name: 'Alpha Project' }), makeRaw({ id: 'p-2', name: 'Beta' })]),
      );
      svc.searchQuery.set('alpha');
      await svc.loadSearchResults();
      expect(svc.filteredProjects()).toHaveLength(1);
      expect(svc.filteredProjects()[0].name).toBe('Alpha Project');
    });
  });
});
