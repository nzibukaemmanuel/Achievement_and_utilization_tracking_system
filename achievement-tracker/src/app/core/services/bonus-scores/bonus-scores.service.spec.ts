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

  describe('loadEnrichmentData()', () => {
    it('populates seniorityMap and projectMap from score groups', async () => {
      setup({ individualMonthlyScores: { content: [makeScoreGroup()], meta: defaultMeta } });
      await service.loadEnrichmentData('pi-1');
      expect(service.seniorityMap().get('emp-1')).toBe('Senior');
      expect(service.projectMap().get('emp-1')).toBe('Project Alpha');
    });

    it('sets lastComputedAt from the latest record', async () => {
      setup({ individualMonthlyScores: { content: [makeScoreGroup()], meta: defaultMeta } });
      await service.loadEnrichmentData('pi-1');
      expect(service.lastComputedAt()).toBe('2025-03-31T12:00:00Z');
    });

    it('does not update lastComputedAt when computedAt is falsy', async () => {
      setup({ individualMonthlyScores: { content: [makeScoreGroup('')], meta: defaultMeta } });
      await service.loadEnrichmentData('pi-1');
      expect(service.lastComputedAt()).toBeNull();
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
});
