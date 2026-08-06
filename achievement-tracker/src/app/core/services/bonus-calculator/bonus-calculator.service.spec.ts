import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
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
  });

  describe('loadMaxPercentOfSalaryMap()', () => {
    const makeBonus = () => ({
      id: 'b-1',
      employee: { id: 'emp-1', fullName: 'John Doe', country: 'GHANA' },
      score: 85,
      amount: 1000,
      maxBonus: 2000,
      maxPercentOfSalary: 12.5,
    });

    it('sets maxPercentOfSalaryMap, earnedBonusScoreMap and earnedBonusMaxBonusMap to empty maps when bonusPeriodId is null', async () => {
      setup();
      await service.loadMaxPercentOfSalaryMap(null);
      expect(service.maxPercentOfSalaryMap().size).toBe(0);
      expect(service.earnedBonusScoreMap().size).toBe(0);
      expect(service.earnedBonusMaxBonusMap().size).toBe(0);
      expect(mockApollo.query).not.toHaveBeenCalled();
    });

    it('populates maxPercentOfSalaryMap keyed by employeeId', async () => {
      setup({ piEarnedBonuses: { content: [makeBonus()], meta: defaultMeta } });
      await service.loadMaxPercentOfSalaryMap('bp-1');
      expect(service.maxPercentOfSalaryMap().get('emp-1')).toBe(12.5);
    });

    it('populates earnedBonusScoreMap with the backend-computed cumulative score', async () => {
      setup({ piEarnedBonuses: { content: [makeBonus()], meta: defaultMeta } });
      await service.loadMaxPercentOfSalaryMap('bp-1');
      expect(service.earnedBonusScoreMap().get('emp-1')).toBe(85);
    });

    it('populates earnedBonusMaxBonusMap with the period-cumulative max bonus', async () => {
      setup({ piEarnedBonuses: { content: [makeBonus()], meta: defaultMeta } });
      await service.loadMaxPercentOfSalaryMap('bp-1');
      expect(service.earnedBonusMaxBonusMap().get('emp-1')).toBe(2000);
    });

    it('passes the bonusPeriodId to the query', async () => {
      setup({ piEarnedBonuses: { content: [], meta: defaultMeta } });
      await service.loadMaxPercentOfSalaryMap('bp-1');
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: expect.objectContaining({
            input: expect.objectContaining({ bonusPeriodId: 'bp-1' }),
          }),
        }),
      );
    });
  });

  describe('updateMaxPercentOfSalary()', () => {
    it('calls the mutation with bonusPeriodId and entries', async () => {
      setup();
      mockApollo.mutate.mockReturnValue(of({ data: { setEmployeeMaxPercentOfSalary: [] } }));
      const entries = [{ employeeId: 'emp-1', maxPercentOfSalary: 15 }];
      await service.updateMaxPercentOfSalary('bp-1', entries);
      expect(mockApollo.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: { input: { bonusPeriodId: 'bp-1', entries } },
        }),
      );
    });

    it('reloads maxPercentOfSalaryMap after saving', async () => {
      mockApollo = {
        query: vi
          .fn()
          .mockReturnValue(of({ data: { piEarnedBonuses: { content: [], meta: defaultMeta } } })),
        mutate: vi.fn().mockReturnValue(of({ data: { setEmployeeMaxPercentOfSalary: [] } })),
      };
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [BonusCalculatorService, { provide: Apollo, useValue: mockApollo }],
      });
      service = TestBed.inject(BonusCalculatorService);

      await service.updateMaxPercentOfSalary('bp-1', [
        { employeeId: 'emp-1', maxPercentOfSalary: 15 },
      ]);
      expect(mockApollo.query).toHaveBeenCalled();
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
