import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { DashboardService } from './dashboard.service';
import {
  GET_DASHBOARD_SUMMARY,
  GET_DASHBOARD_PI_LIST,
  GET_DASHBOARD_PROJECTS,
  GET_TOP_PERFORMING_PROJECTS,
  GET_WORKFORCE_TREND,
  GET_BONUS_EXPENDITURE_REPORT,
} from '@graphql/queries/dashboard.queries';

type QueryArgs = { query: unknown };

const SUMMARY = {
  dashboardSummary: {
    activePiCode: 'PI-2026-Q1',
    totalProjects: 12,
    totalScoringFrameworks: 4,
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

const PROJECTS = {
  projects: {
    content: [
      { id: 'p1', name: 'Alpha', type: 'CLIENT', bonusEligibility: 'CLIENT' },
      { id: 'p2', name: 'Beta', type: 'CLIENT', bonusEligibility: 'CLIENT' },
      { id: 'p3', name: 'Gamma', type: 'INTERNAL', bonusEligibility: 'CLIENT_NON_BILLABLE' },
      { id: 'p4', name: 'Delta', type: 'INTERNAL', bonusEligibility: 'INTERNAL_APPROVED' },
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
      case GET_DASHBOARD_PROJECTS:
        return of({ data: PROJECTS });
      case GET_TOP_PERFORMING_PROJECTS:
        return of({ data: TOP_PROJECTS });
      case GET_WORKFORCE_TREND:
        return of({ data: WORKFORCE_TREND });
      case GET_BONUS_EXPENDITURE_REPORT:
        return of({ data: BONUS_EXPENDITURE_REPORT });
      default:
        return of({ data: null });
    }
  };

  const setup = (impl: (args: QueryArgs) => unknown = routeQuery) => {
    TestBed.resetTestingModule();
    mockApollo = { query: vi.fn().mockImplementation(impl) };
    TestBed.configureTestingModule({
      providers: [DashboardService, { provide: Apollo, useValue: mockApollo }],
    });
    service = TestBed.inject(DashboardService);
  };

  beforeEach(() => setup());

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  describe('initial state', () => {
    it('exposes zeroed signals before loading', () => {
      expect(service.loading()).toBe(false);
      expect(service.justEndedPiCode()).toBeNull();
      expect(service.totalProjects()).toBe(0);
      expect(service.recentPis()).toEqual([]);
      expect(service.workforceTrend()).toBeNull();
    });
  });

  describe('load()', () => {
    it('populates summary signals from the GraphQL response', async () => {
      await service.load();
      expect(service.justEndedPiCode()).toBe('PI-2026-Q1');
      expect(service.totalProjects()).toBe(12);
      expect(service.totalConfigurations()).toBe(4);
    });

    it('computes inactive PIs as total minus the one active PI', async () => {
      await service.load();
      expect(service.totalInactivePis()).toBe(6);
    });

    it('counts all PIs as inactive when there is no active PI', async () => {
      setup((args) =>
        args.query === GET_DASHBOARD_SUMMARY
          ? of({ data: { dashboardSummary: { ...SUMMARY.dashboardSummary, activePiCode: null } } })
          : routeQuery(args),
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

    it('builds project-type slices in the configured order with rounded percentages', async () => {
      await service.load();
      expect(service.projectTypeSlices()).toEqual([
        { label: 'Client Non-Billable', count: 1, percentage: 25 },
        { label: 'Internal Approved', count: 1, percentage: 25 },
        { label: 'Client Billable', count: 2, percentage: 50 },
      ]);
    });

    it('keeps only the top 6 projects and converts taScore to a clamped percentage', async () => {
      await service.load();
      const top = service.topProjects();
      expect(top).toHaveLength(6);
      expect(top[0]).toEqual({ name: 'P1', score: 95 });
      expect(top.some((p) => p.name === 'P7')).toBe(false);
    });

    it('clamps a taScore above 100 to 100', async () => {
      setup((args) =>
        args.query === GET_TOP_PERFORMING_PROJECTS
          ? of({ data: { topPerformingProjects: [{ id: 'x', name: 'Over', taScore: 150 }] } })
          : routeQuery(args),
      );
      await service.load();
      expect(service.topProjects()[0]).toEqual({ name: 'Over', score: 100 });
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
        args.query === GET_DASHBOARD_SUMMARY ? of({ data: null }) : routeQuery(args),
      );
      await service.load();
      expect(service.justEndedPiCode()).toBeNull();
      expect(service.totalProjects()).toBe(0);
      expect(service.totalInactivePis()).toBe(0);
    });

    it('returns empty slices when the projects list is empty', async () => {
      setup((args) =>
        args.query === GET_DASHBOARD_PROJECTS
          ? of({ data: { projects: { content: [] } } })
          : routeQuery(args),
      );
      await service.load();
      expect(service.projectTypeSlices()).toEqual([]);
    });

    it('ignores projects whose type is not in PIE_CHART_LABEL_ORDER', async () => {
      setup((args) =>
        args.query === GET_DASHBOARD_PROJECTS
          ? of({
              data: {
                projects: {
                  content: [{ id: 'p1', name: 'X', type: 'UNKNOWN_TYPE', bonusEligibility: null }],
                },
              },
            })
          : routeQuery(args),
      );
      await service.load();
      expect(service.projectTypeSlices()).toEqual([]);
    });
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
      setup((args) => (args.query === GET_WORKFORCE_TREND ? of({ data: null }) : routeQuery(args)));
      await service.fetchWorkforceTrend('pi-1');
      expect(service.workforceTrend()).toBeNull();
    });
  });

  describe('fetchOverviewByPi()', () => {
    it('populates topProjects and projectTypeSlices, resets overviewLoading', async () => {
      await service.fetchOverviewByPi('pi-1');
      expect(service.topProjects()).toHaveLength(6);
      expect(service.projectTypeSlices().length).toBeGreaterThan(0);
      expect(service.overviewLoading()).toBe(false);
    });

    it('works with a null piPeriodId (no filter)', async () => {
      await service.fetchOverviewByPi(null);
      expect(service.topProjects()).toHaveLength(6);
      expect(service.overviewLoading()).toBe(false);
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
        args.query === GET_BONUS_EXPENDITURE_REPORT ? of({ data: null }) : routeQuery(args),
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
    it('sets justEndedPiCode to the given code', () => {
      service.setActivePiCode('PI-25.1');
      expect(service.justEndedPiCode()).toBe('PI-25.1');
    });

    it('sets justEndedPiCode to null', () => {
      service.setActivePiCode('PI-25.1');
      service.setActivePiCode(null);
      expect(service.justEndedPiCode()).toBeNull();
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
});
