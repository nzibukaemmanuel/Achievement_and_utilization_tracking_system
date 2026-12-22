import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { BonusCalculatorService } from './bonus-calculator.service';

const defaultMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };

const makeScoreGroup = () => ({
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
    computedAt: '2025-03-31T12:00:00Z',
    createdAt: null,
    updatedAt: null,
  },
  extras: [],
});

describe('BonusCalculatorService', () => {
  let service: BonusCalculatorService;
  let mockApollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };

  const setup = (queryData?: unknown) => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: vi.fn().mockReturnValue(of({ data: queryData ?? null })),
      mutate: vi.fn().mockReturnValue(of({ data: null })),
    };
    TestBed.configureTestingModule({
      providers: [BonusCalculatorService, { provide: Apollo, useValue: mockApollo }],
    });
    service = TestBed.inject(BonusCalculatorService);
  };

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('initialises scores as empty array', () => {
    setup();
    expect(service.scores()).toEqual([]);
  });

  it('initialises loading as false', () => {
    setup();
    expect(service.loading()).toBe(false);
  });

  it('initialises computing as false', () => {
    setup();
    expect(service.computing()).toBe(false);
  });

  it('initialises lastComputedAt as null', () => {
    setup();
    expect(service.lastComputedAt()).toBeNull();
  });

  describe('load()', () => {
    it('sets scores from the response', async () => {
      setup({ individualMonthlyScores: { content: [makeScoreGroup()], meta: defaultMeta } });
      await service.load();
      expect(service.scores()).toHaveLength(1);
      expect(service.scores()[0]?.employeeId).toBe('emp-1');
    });

    it('keeps the bonus eligibility stored on each score row', async () => {
      const group = makeScoreGroup();
      const billable = {
        ...group,
        primary: { ...group.primary, bonusEligibility: 'CLIENT_BILLABLE' },
      };
      const nonBillable = {
        ...group,
        employeeId: 'emp-2',
        primary: {
          ...group.primary,
          id: 'ms-2',
          employee: { ...group.primary.employee, id: 'emp-2' },
          bonusEligibility: 'CLIENT_NON_BILLABLE',
        },
      };
      setup({
        individualMonthlyScores: { content: [billable, nonBillable], meta: defaultMeta },
      });
      await service.load();
      expect(service.scores().map((g) => g.primary.bonusEligibility)).toEqual([
        'CLIENT_BILLABLE',
        'CLIENT_NON_BILLABLE',
      ]);
    });

    it('sets meta from the response', async () => {
      const meta = { totalElements: 10, totalPages: 2, currentPage: 0 };
      setup({ individualMonthlyScores: { content: [], meta } });
      await service.load();
      expect(service.meta().totalElements).toBe(10);
    });

    it('sets lastComputedAt from the first record', async () => {
      setup({ individualMonthlyScores: { content: [makeScoreGroup()], meta: defaultMeta } });
      await service.load();
      expect(service.lastComputedAt()).toBe('2025-03-31T12:00:00Z');
    });

    it('does not set lastComputedAt when content is empty', async () => {
      setup({ individualMonthlyScores: { content: [], meta: defaultMeta } });
      await service.load();
      expect(service.lastComputedAt()).toBeNull();
    });

    it('sets loading to false after success', async () => {
      setup({ individualMonthlyScores: { content: [], meta: defaultMeta } });
      await service.load();
      expect(service.loading()).toBe(false);
    });

    it('sets loading to false when data is null', async () => {
      setup(null);
      await service.load();
      expect(service.loading()).toBe(false);
    });

    it('converts 1-based page param to 0-based for the API', async () => {
      setup({ individualMonthlyScores: { content: [], meta: defaultMeta } });
      await service.load({ page: 3 });
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: expect.objectContaining({
            input: expect.objectContaining({ page: expect.objectContaining({ page: 2 }) }),
          }),
        }),
      );
    });
  });

  describe('compute()', () => {
    it('calls the mutation with the bonusPeriodId', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: {} }));
      await service.compute('bp-1');
      expect(mockApollo.mutate).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { bonusPeriodId: 'bp-1' } }),
      );
    });

    it('sets computing to false after the mutation', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: {} }));
      await service.compute('bp-1');
      expect(service.computing()).toBe(false);
    });

    it('does not silence the global error toast, so the backend reason reaches the user', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: {} }));
      await service.compute('bp-1');
      expect(mockApollo.mutate.mock.calls[0][0].context).toBeUndefined();
    });

    it('sets computing to false when the mutation fails', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(throwError(() => new Error('No PI period is linked')));
      await expect(service.compute('bp-1')).rejects.toThrow('No PI period is linked');
      expect(service.computing()).toBe(false);
    });
  });

  describe('loadSkips()', () => {
    const makeSkip = (id: string) => ({
      id,
      employee: { id: `e-${id}`, fullName: 'Afenyo Markin' },
      project: { id: 'p-1', name: 'PMS' },
      periodMonth: 6,
      periodYear: 2026,
      reason: 'BILLABILITY_NOT_SET',
      detail: null,
    });
    const pageOf = (ids: string[], totalPages: number, currentPage: number) =>
      of({
        data: {
          bonusComputeSkips: {
            content: ids.map(makeSkip),
            meta: { totalElements: 3, totalPages, currentPage },
          },
        },
      });

    it('counts one row per employee, project and reason, however many months were skipped', async () => {
      setup();
      const month = (id: string, periodMonth: number) => ({
        ...makeSkip('s-1'),
        id,
        periodMonth,
      });
      mockApollo.query.mockReturnValue(
        of({
          data: {
            bonusComputeSkips: {
              content: [month('a', 6), month('b', 7), month('c', 8)],
              meta: { totalElements: 3, totalPages: 1, currentPage: 0 },
            },
          },
        }),
      );
      await service.loadSkips('bp-1');

      expect(service.skips()).toHaveLength(3);
      expect(service.skipCount()).toBe(1);
    });

    it('loads the skipped rows and exposes the count of grouped rows', async () => {
      setup();
      mockApollo.query.mockReturnValue(pageOf(['s-1', 's-2'], 1, 0));
      await service.loadSkips('bp-1');
      expect(service.skipCount()).toBe(2);
      expect(service.skips()[0].reason).toBe('BILLABILITY_NOT_SET');
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: { bonusPeriodId: 'bp-1', page: { page: 0, pageSize: 100 } },
        }),
      );
    });

    it('fetches every page when there are more than one', async () => {
      setup();
      mockApollo.query
        .mockReturnValueOnce(pageOf(['s-1', 's-2'], 2, 0))
        .mockReturnValueOnce(pageOf(['s-3'], 2, 1));
      await service.loadSkips('bp-1');
      expect(mockApollo.query).toHaveBeenCalledTimes(2);
      expect(service.skips().map((s) => s.id)).toEqual(['s-1', 's-2', 's-3']);
    });

    it('clears the list without querying when there is no bonus period', async () => {
      setup();
      mockApollo.query.mockReturnValue(pageOf(['s-1'], 1, 0));
      await service.loadSkips('bp-1');
      mockApollo.query.mockClear();
      await service.loadSkips(null);
      expect(service.skipCount()).toBe(0);
      expect(mockApollo.query).not.toHaveBeenCalled();
    });

    it('leaves the list empty when the query fails', async () => {
      setup();
      mockApollo.query.mockReturnValue(throwError(() => new Error('boom')));
      await service.loadSkips('bp-1');
      expect(service.skipCount()).toBe(0);
    });
  });

  describe('loadEarnedBonusMaps()', () => {
    const makeBonus = () => ({
      id: 'b-1',
      employee: { id: 'emp-1', fullName: 'John Doe', country: 'GHANA' },
      score: 85,
      amount: 1000,
      maxBonus: 2000,
    });

    it('sets earnedBonusScoreMap and earnedBonusMaxBonusMap to empty maps when bonusPeriodId is null', async () => {
      setup();
      await service.loadEarnedBonusMaps(null);
      expect(service.earnedBonusScoreMap().size).toBe(0);
      expect(service.earnedBonusMaxBonusMap().size).toBe(0);
      expect(mockApollo.query).not.toHaveBeenCalled();
    });

    it('populates earnedBonusScoreMap with the backend-computed cumulative score', async () => {
      setup({ piEarnedBonuses: { content: [makeBonus()], meta: defaultMeta } });
      await service.loadEarnedBonusMaps('bp-1');
      expect(service.earnedBonusScoreMap().get('emp-1')).toBe(85);
    });

    it('populates earnedBonusMaxBonusMap with the period-cumulative max bonus', async () => {
      setup({ piEarnedBonuses: { content: [makeBonus()], meta: defaultMeta } });
      await service.loadEarnedBonusMaps('bp-1');
      expect(service.earnedBonusMaxBonusMap().get('emp-1')).toBe(2000);
    });

    it('passes the bonusPeriodId to the query', async () => {
      setup({ piEarnedBonuses: { content: [], meta: defaultMeta } });
      await service.loadEarnedBonusMaps('bp-1');
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: expect.objectContaining({
            input: expect.objectContaining({ bonusPeriodId: 'bp-1' }),
          }),
        }),
      );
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

    it('initialises monthlyEarnedBonuses as empty array', () => {
      setup();
      expect(service.monthlyEarnedBonuses()).toEqual([]);
    });

    it('sets monthlyEarnedBonuses from the response', async () => {
      setup({
        monthlyEarnedBonuses: { content: [makeMonthlyEarnedBonusGroup()], meta: defaultMeta },
      });
      await service.loadMonthlyEarnedBonuses({ bonusPeriodId: 'bp-1' });
      expect(service.monthlyEarnedBonuses()).toHaveLength(1);
    });

    it('includes extras in the flattened monthlyEarnedBonuses list', async () => {
      const group = {
        ...makeMonthlyEarnedBonusGroup(),
        extras: [{ ...makeMonthlyEarnedBonus(), id: 'meb-2', periodMonth: 4 }],
      };
      setup({ monthlyEarnedBonuses: { content: [group], meta: defaultMeta } });
      await service.loadMonthlyEarnedBonuses({ bonusPeriodId: 'bp-1' });
      expect(service.monthlyEarnedBonuses()).toHaveLength(2);
    });

    it('passes a null employeeId and the bonusPeriodId to the query', async () => {
      setup({ monthlyEarnedBonuses: { content: [], meta: defaultMeta } });
      await service.loadMonthlyEarnedBonuses({ bonusPeriodId: 'bp-1' });
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: expect.objectContaining({
            input: expect.objectContaining({ employeeId: null, bonusPeriodId: 'bp-1' }),
          }),
        }),
      );
    });

    it('sets monthlyLoading to false after completion', async () => {
      setup({ monthlyEarnedBonuses: { content: [], meta: defaultMeta } });
      await service.loadMonthlyEarnedBonuses({});
      expect(service.monthlyLoading()).toBe(false);
    });

    it('does not affect selectedEmployeeMonthlyBonuses', async () => {
      setup({
        monthlyEarnedBonuses: { content: [makeMonthlyEarnedBonusGroup()], meta: defaultMeta },
      });
      await service.loadMonthlyEarnedBonuses({ bonusPeriodId: 'bp-1' });
      expect(service.selectedEmployeeMonthlyBonuses()).toEqual([]);
    });

    it('converts the 1-indexed page param to a 0-indexed page in the query', async () => {
      setup({ monthlyEarnedBonuses: { content: [], meta: defaultMeta } });
      await service.loadMonthlyEarnedBonuses({ bonusPeriodId: 'bp-1', page: 2, pageSize: 10 });
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: expect.objectContaining({
            input: expect.objectContaining({
              page: { page: 1, pageSize: 10, sortBy: 'employeeId', sortDirection: 'ASC' },
            }),
          }),
        }),
      );
    });

    it('sets monthlyEarnedBonusesMeta from the response', async () => {
      const meta = { totalElements: 25, totalPages: 3, currentPage: 1 };
      setup({ monthlyEarnedBonuses: { content: [], meta } });
      await service.loadMonthlyEarnedBonuses({ bonusPeriodId: 'bp-1', page: 2, pageSize: 10 });
      expect(service.monthlyEarnedBonusesMeta()).toEqual(meta);
    });
  });

  describe('loadAllMonthlyEarnedBonuses()', () => {
    const pageOf = (employeeId: string, totalPages: number, currentPage: number) => ({
      monthlyEarnedBonuses: {
        content: [
          {
            employeeId,
            primary: {
              id: `meb-${employeeId}`,
              employee: { id: employeeId, fullName: `Person ${employeeId}`, country: 'GHANA' },
              periodMonth: 3,
              periodYear: 2025,
              score: 85,
              amount: 1000,
              maxBonus: 2000,
              seniorityLevel: 'Senior',
            },
            extras: [],
          },
        ],
        meta: { ...defaultMeta, totalPages, currentPage },
      },
    });

    it('requests pages of 100 until the last page and keeps every row', async () => {
      setup(pageOf('e-1', 3, 0));
      mockApollo.query
        .mockReturnValueOnce(of({ data: pageOf('e-1', 3, 0) }))
        .mockReturnValueOnce(of({ data: pageOf('e-2', 3, 1) }))
        .mockReturnValueOnce(of({ data: pageOf('e-3', 3, 2) }));
      await service.loadAllMonthlyEarnedBonuses({ bonusPeriodId: 'bp-1', periodMonth: 3 });
      expect(mockApollo.query).toHaveBeenCalledTimes(3);
      expect(mockApollo.query).toHaveBeenLastCalledWith(
        expect.objectContaining({
          variables: expect.objectContaining({
            input: expect.objectContaining({
              bonusPeriodId: 'bp-1',
              periodMonth: 3,
              page: expect.objectContaining({ page: 2, pageSize: 100 }),
            }),
          }),
        }),
      );
      expect(service.monthlyEarnedBonuses().map((i) => i.employee.id)).toEqual([
        'e-1',
        'e-2',
        'e-3',
      ]);
    });
  });

  describe('loadSelectedEmployeeMonthlyBonuses()', () => {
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

    it('initialises selectedEmployeeMonthlyBonuses as empty array', () => {
      setup();
      expect(service.selectedEmployeeMonthlyBonuses()).toEqual([]);
    });

    it('sets selectedEmployeeMonthlyBonuses from the response', async () => {
      setup({
        monthlyEarnedBonuses: { content: [makeMonthlyEarnedBonusGroup()], meta: defaultMeta },
      });
      await service.loadSelectedEmployeeMonthlyBonuses({
        employeeId: 'emp-1',
        bonusPeriodId: 'bp-1',
      });
      expect(service.selectedEmployeeMonthlyBonuses()).toHaveLength(1);
    });

    it('passes employeeId and bonusPeriodId to the query', async () => {
      setup({ monthlyEarnedBonuses: { content: [], meta: defaultMeta } });
      await service.loadSelectedEmployeeMonthlyBonuses({
        employeeId: 'emp-1',
        bonusPeriodId: 'bp-1',
      });
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: expect.objectContaining({
            input: expect.objectContaining({ employeeId: 'emp-1', bonusPeriodId: 'bp-1' }),
          }),
        }),
      );
    });

    it('sets selectedEmployeeMonthlyLoading to false after completion', async () => {
      setup({ monthlyEarnedBonuses: { content: [], meta: defaultMeta } });
      await service.loadSelectedEmployeeMonthlyBonuses({ employeeId: 'emp-1' });
      expect(service.selectedEmployeeMonthlyLoading()).toBe(false);
    });

    it('does not affect the full monthlyEarnedBonuses list', async () => {
      setup({
        monthlyEarnedBonuses: { content: [makeMonthlyEarnedBonusGroup()], meta: defaultMeta },
      });
      await service.loadSelectedEmployeeMonthlyBonuses({ employeeId: 'emp-1' });
      expect(service.monthlyEarnedBonuses()).toEqual([]);
    });
  });
});
