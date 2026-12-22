import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { DashboardService } from './dashboard.service';
import { UserService } from '@core/services/user/user.service';
import {
  GET_DASHBOARD_SUMMARY,
  GET_DASHBOARD_PI_LIST,
  GET_TOP_PERFORMING_PROJECTS,
  GET_WORKFORCE_TREND,
  GET_BONUS_EXPENDITURE_REPORT,
  GET_PI_COMPOSITION,
} from '@graphql/queries/dashboard.queries';
import {
  GET_BONUS_PERIOD,
  JUST_ENDED_BONUS_PERIOD,
  LIST_BONUS_PERIODS,
} from '@graphql/queries/bonus-period.queries';
import { GET_JUST_ENDED_PI } from '@graphql/queries/pi.queries';

type QueryArgs = {
  query: unknown;
  variables?: { input?: { status?: string | null } };
};

const SUMMARY = {
  dashboardSummary: {
    totalProjects: 12,
    totalPis: 7,
  },
};

const JUST_ENDED_PI_RESPONSE = {
  justEndedPi: {
    id: 'pi-1',
    code: 'PI-2026-Q1',
    startDate: '2026-01-01',
    endDate: null,
    status: 'COMPLETED',
  },
};

const PI_CONTENT = [
  {
    id: 'pi-1',
    code: 'PI-2026-Q1',
    startDate: '2026-01-01',
    endDate: null,
    status: 'ACTIVE',
    createdAt: '2026-01-05',
  },
  {
    id: 'pi-2',
    code: 'PI-2025-Q4',
    startDate: '2025-10-01',
    endDate: '2025-12-31',
    status: 'FINALIZED',
    createdAt: null,
  },
];

const JUST_ENDED_BP_ITEM = {
  id: 'bp-1',
  code: 'BP-26.1',
  startDate: '2026-01-01',
  endDate: '2026-04-30',
  status: 'FINALIZED',
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
};

const JUST_ENDED_BONUS_PERIOD_RESPONSE = {
  justEndedBonusPeriod: JUST_ENDED_BP_ITEM,
};

const ALL_BONUS_PERIODS = {
  bonusPeriods: {
    content: [
      JUST_ENDED_BP_ITEM,
      {
        id: 'bp-0',
        code: 'BP-25.4',
        startDate: '2025-10-01',
        endDate: '2025-12-31',
        status: 'FINALIZED',
        createdAt: '2025-10-01',
        updatedAt: '2025-10-01',
      },
      {
        id: 'bp-2',
        code: 'BP-26.2',
        startDate: '2026-05-01',
        endDate: '2026-08-31',
        status: 'UPCOMING',
        createdAt: '2026-05-01',
        updatedAt: '2026-05-01',
      },
    ],
    meta: { currentPage: 0, totalElements: 3, totalPages: 1 },
  },
};

const BONUS_PERIOD_DETAIL = {
  bonusPeriod: {
    id: 'bp-1',
    code: 'BP-26.1',
    startDate: '2026-01-01',
    endDate: '2026-04-30',
    status: 'ACTIVE',
    piPeriod: null,
    clientProjects: [],
    createdBy: { id: 'u1', fullName: 'Jane Doe', email: 'jane@example.com' },
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  },
};

const PI_COMPOSITION_RESPONSE = {
  piComposition: {
    piPeriodId: 'bp-1',
    slices: [
      { projectCategory: 'CLIENT', headcount: 2, percentage: 50 },
      { projectCategory: 'CLIENT_NON_BILLABLE', headcount: 1, percentage: 25 },
      { projectCategory: 'INTERNAL_APPROVED', headcount: 1, percentage: 25 },
    ],
  },
};

const TOP_PROJECTS = {
  topPerformingProjects: [
    { id: 't1', name: 'P1', taScore: 95 },
    { id: 't2', name: 'P2', taScore: 80 },
    { id: 't3', name: 'P3', taScore: 70 },
    { id: 't4', name: 'P4', taScore: 60 },
    { id: 't5', name: 'P5', taScore: 50 },
    { id: 't6', name: 'P6', taScore: 40 },
    { id: 't7', name: 'P7', taScore: 150 },
  ],
};

const WORKFORCE_TREND = {
  workforceTrend: {
    piPeriodId: 'pi-1',
    piTotalHeadcount: 42,
    avgPerMonth: 14,
    largestGroup: 'Associate',
    monthlyTotals: [],
    rows: [],
  },
};

const BONUS_EXPENDITURE_REPORT = {
  bonusExpenditureReport: {
    piPeriodId: 'pi-1',
    country: 'GHANA',
    rows: [],
    grandTotal: 5000,
    bonusFteTotal: 2.5,
  },
};

describe('DashboardService', () => {
  let service: DashboardService;
  let mockApollo: { query: ReturnType<typeof vi.fn> };

  const routeQuery = ({ query }: QueryArgs) => {
    switch (query) {
      case GET_DASHBOARD_SUMMARY:
        return of({ data: SUMMARY });
      case GET_JUST_ENDED_PI:
        return of({ data: JUST_ENDED_PI_RESPONSE });
      case GET_DASHBOARD_PI_LIST:
        return of({ data: { piPeriods: { content: PI_CONTENT } } });
      case GET_TOP_PERFORMING_PROJECTS:
        return of({ data: TOP_PROJECTS });
      case GET_WORKFORCE_TREND:
        return of({ data: WORKFORCE_TREND });
      case GET_BONUS_EXPENDITURE_REPORT:
        return of({ data: BONUS_EXPENDITURE_REPORT });
      case GET_BONUS_PERIOD:
        return of({ data: BONUS_PERIOD_DETAIL });
      case GET_PI_COMPOSITION:
        return of({ data: PI_COMPOSITION_RESPONSE });
      case JUST_ENDED_BONUS_PERIOD:
        return of({ data: JUST_ENDED_BONUS_PERIOD_RESPONSE });
      default:
        return of({ data: null });
    }
  };

  const setup = (impl: (args: QueryArgs) => unknown, role = 'ADMIN') => {
    TestBed.resetTestingModule();
    mockApollo = { query: vi.fn().mockImplementation(impl) };
    TestBed.configureTestingModule({
      providers: [
        DashboardService,
        { provide: Apollo, useValue: mockApollo },
        { provide: UserService, useValue: { role: () => role } },
      ],
    });
    service = TestBed.inject(DashboardService);
  };

  const routeByBonusPeriodVariables = (args: {
    query: unknown;
    variables?: { input?: { status?: string | null } };
  }) => {
    if (args.query === LIST_BONUS_PERIODS) {
      return of({ data: ALL_BONUS_PERIODS });
    }
    return routeQuery(args);
  };

  beforeEach(() => setup(routeByBonusPeriodVariables));

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  describe('initial state', () => {
    it('exposes zeroed signals before loading', () => {
      expect(service.loading()).toBe(false);
      expect(service.pi()).toEqual({
        active: null,
        totalProjects: 0,
        totalInactivePis: 0,
        recentPis: [],
        allPiPeriods: [],
        topProjects: [],
      });
      expect(service.workforceTrend()).toBeNull();
      expect(service.bonusPeriod()).toEqual({
        active: null,
        allBonusPeriods: [],
        projectTypeSlices: [],
      });
    });
  });

  describe('load()', () => {
    it('populates summary signals from the GraphQL response', async () => {
      await service.load();
      expect(service.pi().active?.code).toBe('PI-2026-Q1');
      expect(service.pi().totalProjects).toBe(12);
    });

    it('computes inactive PIs as total minus the one active PI', async () => {
      await service.load();
      expect(service.pi().totalInactivePis).toBe(6);
    });

    it('counts all PIs as inactive when there is no active PI', async () => {
      setup((args) =>
        args.query === GET_JUST_ENDED_PI
          ? of({ data: { justEndedPi: null } })
          : routeByBonusPeriodVariables(args),
      );
      await service.load();
      expect(service.pi().totalInactivePis).toBe(7);
    });

    it('maps recent PIs and falls back to startDate when createdAt is empty', async () => {
      await service.load();
      const rows = service.pi().recentPis;
      expect(rows).toHaveLength(2);
      expect(rows[0]).toEqual({
        id: 'pi-1',
        code: 'PI-2026-Q1',
        startDate: '2026-01-01',
        createdAt: '2026-01-05',
        status: 'ACTIVE',
      });
      expect(rows[1].createdAt).toBe('2025-10-01');
    });

    it('resolves the just-ended Bonus Period id/code and full list', async () => {
      await service.load();
      expect(service.bonusPeriod().active).toEqual({ id: 'bp-1', code: 'BP-26.1' });
      expect(service.bonusPeriod().allBonusPeriods.map((bp) => bp.id)).toEqual(['bp-1', 'bp-0']);
    });

    it('builds project-type slices for the just-ended Bonus Period', async () => {
      await service.load();
      expect(service.bonusPeriod().projectTypeSlices).toEqual([
        { label: 'Client Non-Billable', count: 1, percentage: 25 },
        { label: 'Internal Approved', count: 1, percentage: 25 },
        { label: 'Client Billable', count: 2, percentage: 50 },
      ]);
    });

    it('leaves projectTypeSlices empty when there is no just-ended Bonus Period', async () => {
      setup((args) =>
        args.query === JUST_ENDED_BONUS_PERIOD
          ? of({ data: { justEndedBonusPeriod: null } })
          : routeByBonusPeriodVariables(args),
      );
      await service.load();
      expect(service.bonusPeriod().projectTypeSlices).toEqual([]);
      expect(service.bonusPeriod().active).toBeNull();
    });

    it('keeps only the top 6 projects and converts taScore to a clamped percentage', async () => {
      await service.load();
      const top = service.pi().topProjects;
      expect(top).toHaveLength(6);
      expect(top[0]).toEqual({ name: 'P1', score: 95 });
      expect(top.some((p) => p.name === 'P7')).toBe(false);
    });

    it('keeps up to 8 projects for a Delivery Coach', async () => {
      setup(routeByBonusPeriodVariables, 'DELIVERY_COACH');
      await service.load();
      const top = service.pi().topProjects;
      expect(top).toHaveLength(7);
      expect(top.some((p) => p.name === 'P7')).toBe(true);
    });

    it('fetches top projects scoped to the resolved active PI id', async () => {
      await service.load();
      expect(service.pi().active?.id).toBe('pi-1');
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          query: GET_TOP_PERFORMING_PROJECTS,
          variables: { piPeriodId: 'pi-1' },
        }),
      );
    });

    it('clamps a taScore above 100 to 100', async () => {
      setup((args) =>
        args.query === GET_TOP_PERFORMING_PROJECTS
          ? of({ data: { topPerformingProjects: [{ id: 'x', name: 'Over', taScore: 150 }] } })
          : routeByBonusPeriodVariables(args),
      );
      await service.load();
      expect(service.pi().topProjects[0]).toEqual({ name: 'Over', score: 100 });
    });

    it('fetchTopProjectsForPi refetches and replaces topProjects for the given PI id', async () => {
      setup((args) =>
        args.query === GET_TOP_PERFORMING_PROJECTS
          ? of({ data: { topPerformingProjects: [{ id: 'x', name: 'Other', taScore: 42 }] } })
          : routeByBonusPeriodVariables(args),
      );
      await service.fetchTopProjectsForPi('pi-2');
      expect(service.pi().topProjects).toEqual([{ name: 'Other', score: 42 }]);
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          query: GET_TOP_PERFORMING_PROJECTS,
          variables: { piPeriodId: 'pi-2' },
        }),
      );
    });

    it('stores all PI periods', async () => {
      await service.load();
      expect(service.pi().allPiPeriods).toHaveLength(2);
      expect(service.pi().allPiPeriods[0].id).toBe('pi-1');
    });

    it('resets loading to false after completion', async () => {
      await service.load();
      expect(service.loading()).toBe(false);
    });

    it('tolerates an empty summary payload', async () => {
      setup((args) => {
        if (args.query === GET_DASHBOARD_SUMMARY) return of({ data: null });
        if (args.query === GET_JUST_ENDED_PI) return of({ data: { justEndedPi: null } });
        return routeByBonusPeriodVariables(args);
      });
      await service.load();
      expect(service.pi().active).toBeNull();
      expect(service.pi().totalProjects).toBe(0);
      expect(service.pi().totalInactivePis).toBe(0);
    });
  });

  describe('loadIfNeeded()', () => {
    it('does not refetch once the initial load has already completed', async () => {
      await service.load();
      mockApollo.query.mockClear();

      service.loadIfNeeded();
      await Promise.resolve();

      expect(mockApollo.query).not.toHaveBeenCalled();
    });

    it('fetches when called before any load has completed', () => {
      service.loadIfNeeded();
      expect(mockApollo.query).toHaveBeenCalled();
    });
  });

  describe('load() for roles without Overview access (Staffing Team, Finance)', () => {
    it.each(['STAFFING_TEAM', 'FINANCE'])(
      '%s still loads Bonus Period data needed by Allocation Trends/Bonus Expenditure',
      async (role) => {
        setup(routeByBonusPeriodVariables, role);
        await service.load();
        expect(service.bonusPeriod().allBonusPeriods.map((bp) => bp.id)).toEqual(['bp-1', 'bp-0']);
        expect(service.bonusPeriod().active?.id).toBe('bp-1');
        expect(service.bonusPeriod().active?.code).toBe('BP-26.1');
      },
    );

    it.each(['STAFFING_TEAM', 'FINANCE'])(
      '%s skips the Overview-only summary/top-projects fetches (avoids a permission error)',
      async (role) => {
        setup(routeByBonusPeriodVariables, role);
        await service.load();
        expect(service.pi().active).toBeNull();
        expect(service.pi().totalProjects).toBe(0);
        expect(service.pi().recentPis).toEqual([]);
        expect(service.pi().topProjects).toEqual([]);
        expect(mockApollo.query).not.toHaveBeenCalledWith(
          expect.objectContaining({ query: GET_DASHBOARD_SUMMARY }),
        );
        expect(mockApollo.query).not.toHaveBeenCalledWith(
          expect.objectContaining({ query: GET_TOP_PERFORMING_PROJECTS }),
        );
      },
    );
  });

  describe('fetchWorkforceTrend()', () => {
    it('populates the workforceTrend signal', async () => {
      await service.fetchWorkforceTrend('pi-1', 'GH', 'Engineering');
      expect(service.workforceTrend()).toEqual(WORKFORCE_TREND.workforceTrend);
      expect(service.allocationLoading()).toBe(false);
    });

    it('passes the filter through to the query, defaulting optional args to null', async () => {
      await service.fetchWorkforceTrend('pi-9');
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          query: GET_WORKFORCE_TREND,
          variables: { filter: { piPeriodId: 'pi-9', country: null, category: null } },
          fetchPolicy: 'network-only',
        }),
      );
    });

    it('sets workforceTrend to null when the response is empty', async () => {
      setup((args) =>
        args.query === GET_WORKFORCE_TREND ? of({ data: null }) : routeByBonusPeriodVariables(args),
      );
      await service.fetchWorkforceTrend('pi-1');
      expect(service.workforceTrend()).toBeNull();
    });
  });

  describe('fetchOverviewByBonusPeriod()', () => {
    it('populates projectTypeSlices from the given Bonus Period, resets overviewLoading', async () => {
      await service.fetchOverviewByBonusPeriod('bp-1');
      expect(service.bonusPeriod().projectTypeSlices.length).toBeGreaterThan(0);
      expect(service.overviewLoading()).toBe(false);
    });

    it('clears projectTypeSlices for a null bonusPeriodId (no selection)', async () => {
      await service.fetchOverviewByBonusPeriod(null);
      expect(service.bonusPeriod().projectTypeSlices).toEqual([]);
      expect(service.overviewLoading()).toBe(false);
    });

    it('queries piComposition with the Bonus Period id as piPeriodId', async () => {
      await service.fetchOverviewByBonusPeriod('bp-1');
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          query: GET_PI_COMPOSITION,
          variables: { piPeriodId: 'bp-1' },
        }),
      );
    });

    it('ignores composition slices whose category is not in PIE_CHART_LABEL_ORDER', async () => {
      setup((args) =>
        args.query === GET_PI_COMPOSITION
          ? of({
              data: {
                piComposition: {
                  piPeriodId: 'bp-1',
                  slices: [{ projectCategory: 'UNKNOWN_CATEGORY', headcount: 1, percentage: 100 }],
                },
              },
            })
          : routeByBonusPeriodVariables(args),
      );
      await service.fetchOverviewByBonusPeriod('bp-1');
      expect(service.bonusPeriod().projectTypeSlices).toEqual([]);
    });
  });

  describe('fetchBonusExpenditure()', () => {
    it('sets bonusExpenditureReport from the GraphQL response', async () => {
      await service.fetchBonusExpenditure('pi-1', 'GHANA');
      expect(service.bonusExpenditureReport()).toEqual(
        BONUS_EXPENDITURE_REPORT.bonusExpenditureReport,
      );
      expect(service.bonusExpenditureLoading()).toBe(false);
    });

    it('populates bonusWorkforceTrend from the trend query', async () => {
      await service.fetchBonusExpenditure('pi-1', 'GHANA');
      expect(service.bonusWorkforceTrend()).toEqual(WORKFORCE_TREND.workforceTrend);
    });

    it('fetches per-country reports and sets bonusCountryReports when no country is given', async () => {
      await service.fetchBonusExpenditure('pi-1');
      const reports = service.bonusCountryReports();
      expect(reports).toHaveLength(2);
      expect(reports[0].country).toBe('GHANA');
      expect(reports[1].country).toBe('RWANDA');
    });

    it('keeps each country its own rows, so amounts in different currencies are never merged', async () => {
      const rowFor = (bonusAmount: number) => ({
        periodMonth: 6,
        periodYear: 2026,
        projectCategory: 'CLIENT_NON_BILLABLE',
        seniorityLevel: 'Junior Associate',
        maxAmount: 100,
        bonusAmount,
      });
      setup((args) => {
        if (args.query !== GET_BONUS_EXPENDITURE_REPORT) return routeByBonusPeriodVariables(args);
        const country = (args.variables as { filter?: { country?: string | null } })?.filter
          ?.country;
        const rows =
          country === 'GHANA' ? [rowFor(750)] : country === 'RWANDA' ? [rowFor(75000)] : [];
        return of({
          data: {
            bonusExpenditureReport: {
              piPeriodId: 'pi-1',
              country,
              rows,
              grandTotal: 0,
              bonusFteTotal: 0,
            },
          },
        });
      });

      await service.fetchBonusExpenditure('pi-1');

      const [ghana, rwanda] = service.bonusCountryReports();
      expect(ghana.rows.map((r) => r.bonusAmount)).toEqual([750]);
      expect(rwanda.rows.map((r) => r.bonusAmount)).toEqual([75000]);
    });

    it('sets bonusCountryReports to empty when a specific country is selected', async () => {
      await service.fetchBonusExpenditure('pi-1', 'GHANA');
      expect(service.bonusCountryReports()).toEqual([]);
    });

    it('sets bonusExpenditureReport to null when the response is empty', async () => {
      setup((args) =>
        args.query === GET_BONUS_EXPENDITURE_REPORT
          ? of({ data: null })
          : routeByBonusPeriodVariables(args),
      );
      await service.fetchBonusExpenditure('pi-1', 'GHANA');
      expect(service.bonusExpenditureReport()).toBeNull();
    });

    it('resets bonusExpenditureLoading to false after completion', async () => {
      await service.fetchBonusExpenditure('pi-1', 'GHANA');
      expect(service.bonusExpenditureLoading()).toBe(false);
    });
  });

  describe('setActivePi()', () => {
    const pi1 = { id: 'pi-25.1', code: 'PI-25.1' };
    const pi2 = { id: 'pi-25.2', code: 'PI-25.2' };

    it('sets active to the given pi', () => {
      service.setActivePi(pi1);
      expect(service.pi().active).toEqual(pi1);
    });

    it('sets active to null', () => {
      service.setActivePi(pi1);
      service.setActivePi(null);
      expect(service.pi().active).toBeNull();
    });

    it('increments totalInactivePis when going from active to no active PI', () => {
      service.setActivePi(pi1);
      const before = service.pi().totalInactivePis;
      service.setActivePi(null);
      expect(service.pi().totalInactivePis).toBe(before + 1);
    });

    it('decrements totalInactivePis when going from no active PI to active', () => {
      service.pi.update((s) => ({ ...s, totalInactivePis: 5 }));
      const before = service.pi().totalInactivePis;
      service.setActivePi(pi1);
      expect(service.pi().totalInactivePis).toBe(before - 1);
    });

    it('does not go below 0 for totalInactivePis', () => {
      service.pi.update((s) => ({ ...s, totalInactivePis: 0 }));
      service.setActivePi(pi1);
      expect(service.pi().totalInactivePis).toBe(0);
    });

    it('does not change totalInactivePis when active state does not change', () => {
      service.setActivePi(pi1);
      service.pi.update((s) => ({ ...s, totalInactivePis: 3 }));
      service.setActivePi(pi2);
      expect(service.pi().totalInactivePis).toBe(3);
    });
  });

  describe('refreshSummary()', () => {
    it('refreshes active and totalInactivePis from a fresh summary fetch', async () => {
      await service.load();
      await service.refreshSummary();
      expect(service.pi().active).toEqual({ id: 'pi-1', code: 'PI-2026-Q1' });
      expect(service.pi().totalInactivePis).toBe(6);
    });
  });
});
