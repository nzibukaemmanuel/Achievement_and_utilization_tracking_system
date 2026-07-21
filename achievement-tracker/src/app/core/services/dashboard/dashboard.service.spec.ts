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
} from '@graphql/queries/dashboard.queries';
import { GET_BONUS_PERIOD, LIST_BONUS_PERIODS } from '@graphql/queries/bonus-period.queries';

type QueryArgs = {
  query: unknown;
  variables?: { input?: { status?: string | null } };
};

const SUMMARY = {
  dashboardSummary: {
    activePiCode: 'PI-2026-Q1',
    totalProjects: 12,
    totalPis: 7,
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
    createdAt: null, // exercises the createdAt ?? startDate fallback in toPiRow
  },
];

const JUST_ENDED_BONUS_PERIOD = {
  bonusPeriods: {
    content: [
      {
        id: 'bp-1',
        code: 'BP-26.1',
        startDate: '2026-01-01',
        endDate: '2026-04-30',
        status: 'FINALIZED',
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
    ],
    meta: { currentPage: 0, totalElements: 1, totalPages: 1 },
  },
};

const ALL_BONUS_PERIODS = {
  bonusPeriods: {
    content: [
      JUST_ENDED_BONUS_PERIOD.bonusPeriods.content[0],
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
    clientProjects: [
      { id: 'p1', name: 'Alpha', type: 'CLIENT', bonusEligibility: 'CLIENT' },
      { id: 'p2', name: 'Beta', type: 'CLIENT', bonusEligibility: 'CLIENT' },
      { id: 'p3', name: 'Gamma', type: 'INTERNAL', bonusEligibility: 'CLIENT_NON_BILLABLE' },
      { id: 'p4', name: 'Delta', type: 'INTERNAL', bonusEligibility: 'INTERNAL_APPROVED' },
    ],
    createdBy: { id: 'u1', fullName: 'Jane Doe', email: 'jane@example.com' },
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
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
    { id: 't7', name: 'P7', taScore: 150 }, // 7th item: dropped by slice(0, 6)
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
      return args.variables?.input?.status === 'FINALIZED'
        ? of({ data: JUST_ENDED_BONUS_PERIOD })
        : of({ data: ALL_BONUS_PERIODS });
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
      expect(service.activePiCode()).toBeNull();
      expect(service.totalProjects()).toBe(0);
      expect(service.recentPis()).toEqual([]);
      expect(service.workforceTrend()).toBeNull();
      expect(service.justEndedBonusPeriodCode()).toBeNull();
      expect(service.allBonusPeriods()).toEqual([]);
    });
  });

  describe('load()', () => {
    it('populates summary signals from the GraphQL response', async () => {
      await service.load();
      expect(service.activePiCode()).toBe('PI-2026-Q1');
      expect(service.totalProjects()).toBe(12);
    });

    it('computes inactive PIs as total minus the one active PI', async () => {
      await service.load();
      expect(service.totalInactivePis()).toBe(6);
    });

    it('counts all PIs as inactive when there is no active PI', async () => {
      setup((args) =>
        args.query === GET_DASHBOARD_SUMMARY
          ? of({ data: { dashboardSummary: { ...SUMMARY.dashboardSummary, activePiCode: null } } })
          : routeByBonusPeriodVariables(args),
      );
      await service.load();
      expect(service.totalInactivePis()).toBe(7);
    });

    it('maps recent PIs and falls back to startDate when createdAt is empty', async () => {
      await service.load();
      const rows = service.recentPis();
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
      expect(service.justEndedBonusPeriodId()).toBe('bp-1');
      expect(service.justEndedBonusPeriodCode()).toBe('BP-26.1');
      // bp-2 is UPCOMING and filtered out, matching fetchAllPiPeriods' behavior for PI periods.
      expect(service.allBonusPeriods().map((bp) => bp.id)).toEqual(['bp-1', 'bp-0']);
    });

    it('builds project-type slices for the just-ended Bonus Period', async () => {
      await service.load();
      expect(service.projectTypeSlices()).toEqual([
        { label: 'Client Non-Billable', count: 1, percentage: 25 },
        { label: 'Internal Approved', count: 1, percentage: 25 },
        { label: 'Client Billable', count: 2, percentage: 50 },
      ]);
    });

    it('leaves projectTypeSlices empty when there is no just-ended Bonus Period', async () => {
      setup((args) =>
        args.query === LIST_BONUS_PERIODS && args.variables?.input?.status === 'FINALIZED'
          ? of({ data: { bonusPeriods: { content: [] } } })
          : routeByBonusPeriodVariables(args),
      );
      await service.load();
      expect(service.projectTypeSlices()).toEqual([]);
      expect(service.justEndedBonusPeriodId()).toBeNull();
    });

    it('keeps only the top 6 projects and converts taScore to a clamped percentage', async () => {
      await service.load();
      const top = service.topProjects();
      expect(top).toHaveLength(6);
      expect(top[0]).toEqual({ name: 'P1', score: 95 });
      expect(top.some((p) => p.name === 'P7')).toBe(false);
    });

    it('keeps up to 8 projects for a Delivery Coach', async () => {
      setup(routeByBonusPeriodVariables, 'DELIVERY_COACH');
      await service.load();
      const top = service.topProjects();
      expect(top).toHaveLength(7);
      expect(top.some((p) => p.name === 'P7')).toBe(true);
    });

    it('fetches top projects scoped to the resolved active PI id', async () => {
      await service.load();
      expect(service.activePiId()).toBe('pi-1');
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
      expect(service.topProjects()[0]).toEqual({ name: 'Over', score: 100 });
    });

    it('fetchTopProjectsForPi refetches and replaces topProjects for the given PI id', async () => {
      setup((args) =>
        args.query === GET_TOP_PERFORMING_PROJECTS
          ? of({ data: { topPerformingProjects: [{ id: 'x', name: 'Other', taScore: 42 }] } })
          : routeByBonusPeriodVariables(args),
      );
      await service.fetchTopProjectsForPi('pi-2');
      expect(service.topProjects()).toEqual([{ name: 'Other', score: 42 }]);
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          query: GET_TOP_PERFORMING_PROJECTS,
          variables: { piPeriodId: 'pi-2' },
        }),
      );
    });

    it('stores all PI periods', async () => {
      await service.load();
      expect(service.allPiPeriods()).toHaveLength(2);
      expect(service.allPiPeriods()[0].id).toBe('pi-1');
    });

    it('resets loading to false after completion', async () => {
      await service.load();
      expect(service.loading()).toBe(false);
    });

    it('tolerates an empty summary payload', async () => {
      setup((args) =>
        args.query === GET_DASHBOARD_SUMMARY
          ? of({ data: null })
          : routeByBonusPeriodVariables(args),
      );
      await service.load();
      expect(service.activePiCode()).toBeNull();
      expect(service.totalProjects()).toBe(0);
      expect(service.totalInactivePis()).toBe(0);
    });
  });

  describe('load() for roles without Overview access (Staffing Team, Finance)', () => {
    it.each(['STAFFING_TEAM', 'FINANCE'])(
      '%s still loads Bonus Period data needed by Allocation Trends/Bonus Expenditure',
      async (role) => {
        setup(routeByBonusPeriodVariables, role);
        await service.load();
        expect(service.allBonusPeriods().map((bp) => bp.id)).toEqual(['bp-1', 'bp-0']);
        expect(service.justEndedBonusPeriodId()).toBe('bp-1');
        expect(service.justEndedBonusPeriodCode()).toBe('BP-26.1');
      },
    );

    it.each(['STAFFING_TEAM', 'FINANCE'])(
      '%s skips the Overview-only summary/top-projects fetches (avoids a permission error)',
      async (role) => {
        setup(routeByBonusPeriodVariables, role);
        await service.load();
        expect(service.activePiCode()).toBeNull();
        expect(service.totalProjects()).toBe(0);
        expect(service.recentPis()).toEqual([]);
        expect(service.topProjects()).toEqual([]);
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
      expect(service.projectTypeSlices().length).toBeGreaterThan(0);
      expect(service.overviewLoading()).toBe(false);
    });

    it('clears projectTypeSlices for a null bonusPeriodId (no selection)', async () => {
      await service.fetchOverviewByBonusPeriod(null);
      expect(service.projectTypeSlices()).toEqual([]);
      expect(service.overviewLoading()).toBe(false);
    });

    it('ignores client projects whose eligibility/type is not in PIE_CHART_LABEL_ORDER', async () => {
      setup((args) =>
        args.query === GET_BONUS_PERIOD
          ? of({
              data: {
                bonusPeriod: {
                  ...BONUS_PERIOD_DETAIL.bonusPeriod,
                  clientProjects: [
                    { id: 'p1', name: 'X', type: 'UNKNOWN_TYPE', bonusEligibility: null },
                  ],
                },
              },
            })
          : routeByBonusPeriodVariables(args),
      );
      await service.fetchOverviewByBonusPeriod('bp-1');
      expect(service.projectTypeSlices()).toEqual([]);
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

  describe('setActivePiCode()', () => {
    it('sets activePiCode to the given code', () => {
      service.setActivePiCode('PI-25.1');
      expect(service.activePiCode()).toBe('PI-25.1');
    });

    it('sets activePiCode to null', () => {
      service.setActivePiCode('PI-25.1');
      service.setActivePiCode(null);
      expect(service.activePiCode()).toBeNull();
    });

    it('increments totalInactivePis when going from active to no active PI', () => {
      service.setActivePiCode('PI-25.1');
      const before = service.totalInactivePis();
      service.setActivePiCode(null);
      expect(service.totalInactivePis()).toBe(before + 1);
    });

    it('decrements totalInactivePis when going from no active PI to active', () => {
      service['totalInactivePis'].set(5);
      const before = service.totalInactivePis();
      service.setActivePiCode('PI-25.1');
      expect(service.totalInactivePis()).toBe(before - 1);
    });

    it('does not go below 0 for totalInactivePis', () => {
      service['totalInactivePis'].set(0);
      service.setActivePiCode('PI-25.1');
      expect(service.totalInactivePis()).toBe(0);
    });

    it('does not change totalInactivePis when active state does not change', () => {
      service.setActivePiCode('PI-25.1');
      service['totalInactivePis'].set(3);
      service.setActivePiCode('PI-25.2');
      expect(service.totalInactivePis()).toBe(3);
    });
  });

  describe('refreshSummary()', () => {
    it('refreshes activePiCode and totalInactivePis from a fresh summary fetch', async () => {
      await service.refreshSummary();
      expect(service.activePiCode()).toBe('PI-2026-Q1');
      expect(service.totalInactivePis()).toBe(6);
    });
  });
});
