import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { BonusScoresService } from './bonus-scores.service';

const defaultMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };

const makeBonus = () => ({
  id: 'b-1',
  employee: { id: 'emp-1', fullName: 'John Doe', country: 'GHANA' },
  score: 85,
  amount: 1000,
  maxBonus: 2000,
  maxPercentOfSalary: 12.5,
});

const makeScoreGroup = (computedAt = '2025-03-31T12:00:00Z') => ({
  employeeId: 'emp-1',
  primary: {
    id: 'ms-1',
    employee: { id: 'emp-1', fullName: 'John Doe', country: 'GHANA' },
    project: { id: 'proj-1', name: 'Project Alpha' },
    pta: { id: 'pta-1', taScore: 90 },
    periodMonth: 3,
    periodYear: 2025,
    capacityPercent: 100,
    seniorityLevel: 'Senior',
    score: 85,
    maxBonus: 2000,
    weightedAmount: 1000,
    numberOfDays: 20,
    computedAt,
    createdAt: null,
    updatedAt: null,
  },
  extras: [],
});

const makeMonthlyBonus = (employeeId: string, seniorityLevel: string, periodMonth = 3) => ({
  id: `meb-${employeeId}-${periodMonth}`,
  employee: { id: employeeId, fullName: `Person ${employeeId}`, country: 'GHANA' },
  periodMonth,
  periodYear: 2025,
  score: 85,
  amount: 1000,
  maxBonus: 2000,
  seniorityLevel,
});

const noMonthlyBonuses = { content: [], meta: defaultMeta };

describe('BonusScoresService', () => {
  let service: BonusScoresService;
  let mockApollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };

  const setup = (queryData?: unknown) => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: vi.fn().mockReturnValue(of({ data: queryData ?? null })),
      mutate: vi.fn().mockReturnValue(of({ data: null })),
    };
    TestBed.configureTestingModule({
      providers: [BonusScoresService, { provide: Apollo, useValue: mockApollo }],
    });
    service = TestBed.inject(BonusScoresService);
  };

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  describe('loadEarnedBonuses()', () => {
    it('sets bonuses from the response', async () => {
      setup({ piEarnedBonuses: { content: [makeBonus()], meta: defaultMeta } });
      await service.loadEarnedBonuses({ bonusPeriodId: 'pi-1', page: 1 });
      expect(service.bonuses()).toHaveLength(1);
      expect(service.bonuses()[0]?.id).toBe('b-1');
    });

    it('sets bonusesMeta from the response', async () => {
      const meta = { totalElements: 5, totalPages: 2, currentPage: 0 };
      setup({ piEarnedBonuses: { content: [], meta } });
      await service.loadEarnedBonuses();
      expect(service.bonusesMeta().totalElements).toBe(5);
    });

    it('sets bonusesLoading to false after success', async () => {
      setup({ piEarnedBonuses: { content: [], meta: defaultMeta } });
      await service.loadEarnedBonuses();
      expect(service.bonusesLoading()).toBe(false);
    });

    it('sets bonusesLoading to false when data is null', async () => {
      setup(null);
      await service.loadEarnedBonuses();
      expect(service.bonusesLoading()).toBe(false);
    });

    it('converts 1-based page param to 0-based for the API', async () => {
      setup({ piEarnedBonuses: { content: [], meta: defaultMeta } });
      await service.loadEarnedBonuses({ page: 2 });
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: expect.objectContaining({
            input: expect.objectContaining({ page: expect.objectContaining({ page: 1 }) }),
          }),
        }),
      );
    });
  });

  describe('loadAllEarnedBonuses()', () => {
    it('fetches every page and keeps all the bonuses', async () => {
      setup();
      mockApollo.query
        .mockReturnValueOnce(
          of({
            data: {
              piEarnedBonuses: {
                content: [makeBonus()],
                meta: { totalElements: 2, totalPages: 2, currentPage: 0 },
              },
            },
          }),
        )
        .mockReturnValueOnce(
          of({
            data: {
              piEarnedBonuses: {
                content: [{ ...makeBonus(), id: 'b-2' }],
                meta: { totalElements: 2, totalPages: 2, currentPage: 1 },
              },
            },
          }),
        );
      await service.loadAllEarnedBonuses({ bonusPeriodId: 'pi-1' });
      expect(mockApollo.query).toHaveBeenCalledTimes(2);
      expect(service.bonuses().map((b) => b.id)).toEqual(['b-1', 'b-2']);
    });

    it('leaves bonuses and meta untouched when the response has no data', async () => {
      setup(null);
      await service.loadAllEarnedBonuses();
      expect(service.bonuses()).toEqual([]);
      expect(service.bonusesLoading()).toBe(false);
    });
  });

  describe('loadEnrichmentData()', () => {
    it('populates seniorityMap and projectMap from score groups', async () => {
      setup({
        individualMonthlyScores: { content: [makeScoreGroup()], meta: defaultMeta },
        monthlyEarnedBonuses: noMonthlyBonuses,
      });
      await service.loadEnrichmentData('pi-1');
      expect(service.seniorityMap().get('emp-1')).toBe('Senior');
      expect(service.projectMap().get('emp-1')).toBe('Project Alpha');
    });

    it('sets lastComputedAt from the latest record', async () => {
      setup({
        individualMonthlyScores: { content: [makeScoreGroup()], meta: defaultMeta },
        monthlyEarnedBonuses: noMonthlyBonuses,
      });
      await service.loadEnrichmentData('pi-1');
      expect(service.lastComputedAt()).toBe('2025-03-31T12:00:00Z');
    });

    it('does not update lastComputedAt when computedAt is falsy', async () => {
      setup({
        individualMonthlyScores: { content: [makeScoreGroup('')], meta: defaultMeta },
        monthlyEarnedBonuses: noMonthlyBonuses,
      });
      await service.loadEnrichmentData('pi-1');
      expect(service.lastComputedAt()).toBeNull();
    });

    it('fills the position of employees without a project from their monthly earned bonuses', async () => {
      setup({
        individualMonthlyScores: { content: [makeScoreGroup()], meta: defaultMeta },
        monthlyEarnedBonuses: {
          content: [
            {
              employeeId: 'emp-2',
              primary: makeMonthlyBonus('emp-2', 'Jr. Associate'),
              extras: [],
            },
          ],
          meta: defaultMeta,
        },
      });
      await service.loadEnrichmentData('pi-1');
      expect(service.seniorityMap().get('emp-2')).toBe('Jr. Associate');
      expect(service.projectMap().has('emp-2')).toBe(false);
    });

    it('keeps the position from the scores over the monthly earned bonuses', async () => {
      setup({
        individualMonthlyScores: { content: [makeScoreGroup()], meta: defaultMeta },
        monthlyEarnedBonuses: {
          content: [
            { employeeId: 'emp-1', primary: makeMonthlyBonus('emp-1', 'Junior'), extras: [] },
          ],
          meta: defaultMeta,
        },
      });
      await service.loadEnrichmentData('pi-1');
      expect(service.seniorityMap().get('emp-1')).toBe('Senior');
    });

    it('uses the latest month for the position of an employee without scores', async () => {
      setup({
        individualMonthlyScores: { content: [], meta: defaultMeta },
        monthlyEarnedBonuses: {
          content: [
            {
              employeeId: 'emp-2',
              primary: makeMonthlyBonus('emp-2', 'Associate', 6),
              extras: [makeMonthlyBonus('emp-2', 'Jr. Associate', 3)],
            },
          ],
          meta: defaultMeta,
        },
      });
      await service.loadEnrichmentData('pi-1');
      expect(service.seniorityMap().get('emp-2')).toBe('Associate');
    });

    it('handles null data without throwing', async () => {
      setup(null);
      await expect(service.loadEnrichmentData(null)).resolves.not.toThrow();
    });
  });

  describe('computeScores()', () => {
    it('calls the mutation with the bonusPeriodId', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: {} }));
      await service.computeScores('pi-1');
      expect(mockApollo.mutate).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { bonusPeriodId: 'pi-1' } }),
      );
    });

    it('sets computing to false after the mutation', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: {} }));
      await service.computeScores('pi-1');
      expect(service.computing()).toBe(false);
    });
  });

  describe('loadMonthlyEarnedBonuses()', () => {
    const makeMonthlyEarnedBonus = () => ({
      id: 'meb-1',
      employee: { id: 'emp-1', fullName: 'John Doe', country: 'GHANA' },
      periodMonth: 3,
      periodYear: 2025,
      score: 85,
      amount: 1000,
      maxBonus: 2000,
      seniorityLevel: 'Senior',
    });

    const makeMonthlyEarnedBonusGroup = () => ({
      employeeId: 'emp-1',
      primary: makeMonthlyEarnedBonus(),
      extras: [],
    });

    it('sets monthlyEarnedBonuses from the response', async () => {
      setup({
        monthlyEarnedBonuses: { content: [makeMonthlyEarnedBonusGroup()], meta: defaultMeta },
      });
      await service.loadMonthlyEarnedBonuses({ bonusPeriodId: 'pi-1', employeeId: 'emp-1' });
      expect(service.monthlyEarnedBonuses()).toHaveLength(1);
    });

    it('includes extras in the flattened monthlyEarnedBonuses list', async () => {
      const group = {
        ...makeMonthlyEarnedBonusGroup(),
        extras: [{ ...makeMonthlyEarnedBonus(), id: 'meb-2', periodMonth: 4 }],
      };
      setup({ monthlyEarnedBonuses: { content: [group], meta: defaultMeta } });
      await service.loadMonthlyEarnedBonuses({ bonusPeriodId: 'pi-1', employeeId: 'emp-1' });
      expect(service.monthlyEarnedBonuses()).toHaveLength(2);
    });

    it('sets monthlyLoading to false after load', async () => {
      setup({ monthlyEarnedBonuses: { content: [], meta: defaultMeta } });
      await service.loadMonthlyEarnedBonuses({ bonusPeriodId: 'pi-1' });
      expect(service.monthlyLoading()).toBe(false);
    });

    it('handles null data without throwing', async () => {
      setup(null);
      await expect(service.loadMonthlyEarnedBonuses({})).resolves.not.toThrow();
    });
  });

  describe('fetchAllEarnedBonuses()', () => {
    const pageOf = (id: string, currentPage: number, totalPages: number) =>
      of({
        data: {
          piEarnedBonuses: {
            content: [{ ...makeBonus(), id }],
            meta: { totalElements: 2, totalPages, currentPage },
          },
        },
      });

    it('returns every page without changing the page list', async () => {
      setup();
      mockApollo.query
        .mockReturnValueOnce(pageOf('b-1', 0, 2))
        .mockReturnValueOnce(pageOf('b-2', 1, 2));
      const result = await service.fetchAllEarnedBonuses('bp-1');
      expect(result.map((b) => b.id)).toEqual(['b-1', 'b-2']);
      expect(service.bonuses()).toEqual([]);
    });

    it('asks for the whole period, not a search', async () => {
      setup();
      mockApollo.query.mockReturnValueOnce(pageOf('b-1', 0, 1));
      await service.fetchAllEarnedBonuses('bp-1');
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: {
            input: expect.objectContaining({ bonusPeriodId: 'bp-1', search: null }),
          },
        }),
      );
    });

    it('rejects when a page returns no data', async () => {
      setup(null);
      await expect(service.fetchAllEarnedBonuses('bp-1')).rejects.toThrow();
    });
  });

  describe('fetchComputeSkips()', () => {
    const skip = (id: string) => ({
      id,
      employee: { id: 'emp-1', fullName: 'John Doe' },
      project: { id: 'proj-1', name: 'Project Alpha' },
      periodMonth: 3,
      periodYear: 2025,
      reason: 'NO_CLOCKIT_HOURS',
      detail: null,
    });

    it('returns no skips and makes no request without a period', async () => {
      setup();
      expect(await service.fetchComputeSkips(null)).toEqual([]);
      expect(mockApollo.query).not.toHaveBeenCalled();
    });

    it('returns the skips of every page', async () => {
      setup();
      mockApollo.query
        .mockReturnValueOnce(
          of({
            data: {
              bonusComputeSkips: {
                content: [skip('s-1')],
                meta: { totalElements: 2, totalPages: 2, currentPage: 0 },
              },
            },
          }),
        )
        .mockReturnValueOnce(
          of({
            data: {
              bonusComputeSkips: {
                content: [skip('s-2')],
                meta: { totalElements: 2, totalPages: 2, currentPage: 1 },
              },
            },
          }),
        );
      const result = await service.fetchComputeSkips('bp-1');
      expect(result.map((s) => s.id)).toEqual(['s-1', 's-2']);
    });

    it('rejects when the request returns no data', async () => {
      setup(null);
      await expect(service.fetchComputeSkips('bp-1')).rejects.toThrow();
    });
  });
});
