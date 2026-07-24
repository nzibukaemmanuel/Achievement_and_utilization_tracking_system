import { Injectable, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { UserService } from '@core/services/user/user.service';
import type {
  DashboardPiItem,
  DashboardPiRow,
  DashboardPiSummary,
  DashboardBonusPeriodSummary,
  TopProject,
  ProjectTypeSlice,
  WorkforceTrendData,
  BonusExpenditureReportData,
  GetDashboardSummaryResponse,
  GetDashboardPiListResponse,
  GetDashboardPiListVars,
  GetTopPerformingProjectsResponse,
  GetTopPerformingProjectsVars,
  GetWorkforceTrendResponse,
  GetWorkforceTrendVars,
  GetBonusExpenditureReportResponse,
  GetBonusExpenditureReportVars,
} from '@core/types/dashboard.types';
import type {
  BonusPeriodListItem,
  BonusPeriodProjectRef,
  GetBonusPeriodResponse,
  GetBonusPeriodVars,
  ListBonusPeriodsResponse,
  ListBonusPeriodsVars,
} from '@core/types/bonus-period.types';
import type { PageInput } from '@core/types/gql-page.types';
import {
  GET_DASHBOARD_SUMMARY,
  GET_DASHBOARD_PI_LIST,
  GET_TOP_PERFORMING_PROJECTS,
  GET_WORKFORCE_TREND,
  GET_BONUS_EXPENDITURE_REPORT,
} from '@graphql/queries/dashboard.queries';
import { GET_BONUS_PERIOD, LIST_BONUS_PERIODS } from '@graphql/queries/bonus-period.queries';
import {
  ALL_PERIODS_PAGE,
  BONUS_ELIGIBILITY_LABELS,
  PIE_CHART_LABEL_ORDER,
  RECENT_PI_PAGE,
  JUST_ENDED_BONUS_PERIOD_PAGE,
  getTopProjectsLimit,
} from '@core/data/dashboard.data';
import { ADMIN_AND_DELIVERY_COACH, hasRole } from '@helpers/permissions';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly _apollo = inject(Apollo);
  private readonly _userService = inject(UserService);

  public readonly loading = signal(false);
  public readonly overviewLoading = signal(false);

  public readonly pi = signal<DashboardPiSummary>({
    active: null,
    totalProjects: 0,
    totalInactivePis: 0,
    recentPis: [],
    allPiPeriods: [],
    topProjects: [],
  });

  // `active` here holds the just-ended Bonus Period (most recent FINALIZED),
  // mirroring how `pi.active` really means "just-ended PI" — see
  // fetchJustEndedBonusPeriod() for why ACTIVE status isn't used.
  public readonly bonusPeriod = signal<DashboardBonusPeriodSummary>({
    active: null,
    allBonusPeriods: [],
    projectTypeSlices: [],
  });

  public readonly workforceTrend = signal<WorkforceTrendData | null>(null);
  public readonly allocationLoading = signal(false);
  public readonly bonusWorkforceTrend = signal<WorkforceTrendData | null>(null);
  public readonly bonusExpenditureReport = signal<BonusExpenditureReportData | null>(null);
  public readonly bonusCountryReports = signal<{ country: string; grandTotal: number }[]>([]);
  public readonly bonusExpenditureLoading = signal(false);

  public async load(): Promise<void> {
    this.loading.set(true);
    try {
      const allPiPeriods = await this.fetchAllPiPeriods();
      this.pi.update((s) => ({ ...s, allPiPeriods }));

      // Bonus Period data backs Allocation Trends' and Bonus Expenditure's BP
      // filters, so every role that reaches the dashboard needs it — unlike
      // the Overview-only fields below, which only Admin/Delivery Coach see.
      const [justEndedBonusPeriod, allBonusPeriods] = await Promise.all([
        this.fetchJustEndedBonusPeriod(),
        this.fetchAllBonusPeriods(),
      ]);
      this.bonusPeriod.update((s) => ({
        ...s,
        active: justEndedBonusPeriod
          ? { id: justEndedBonusPeriod.id, code: justEndedBonusPeriod.code }
          : null,
        allBonusPeriods,
      }));

      if (hasRole(this._userService.role(), ADMIN_AND_DELIVERY_COACH)) {
        const [summary, recentPis] = await Promise.all([
          this.fetchDashboardSummary(),
          this.fetchRecentPis(),
        ]);

        const activePiId = allPiPeriods.find((pi) => pi.code === summary.activePiCode)?.id ?? null;

        const [topProjects, projectTypeSlices] = await Promise.all([
          this.fetchTopProjects(activePiId),
          justEndedBonusPeriod
            ? this.fetchBonusComposition(justEndedBonusPeriod.id)
            : Promise.resolve([]),
        ]);

        this.pi.set({
          active:
            summary.activePiCode && activePiId
              ? { id: activePiId, code: summary.activePiCode }
              : null,
          totalProjects: summary.totalProjects,
          totalInactivePis: summary.totalPis - (summary.activePiCode ? 1 : 0),
          recentPis,
          allPiPeriods,
          topProjects,
        });
        this.bonusPeriod.update((s) => ({ ...s, projectTypeSlices }));
      }
    } finally {
      this.loading.set(false);
    }
  }

  public async fetchWorkforceTrend(
    piPeriodId: string,
    country?: string | null,
    category?: string | null,
  ): Promise<void> {
    this.allocationLoading.set(true);
    try {
      const { data } = await firstValueFrom(
        this._apollo.query<GetWorkforceTrendResponse, GetWorkforceTrendVars>({
          query: GET_WORKFORCE_TREND,
          variables: {
            filter: { piPeriodId, country: country ?? null, category: category ?? null },
          },
          fetchPolicy: 'network-only',
        }),
      );
      this.workforceTrend.set(data?.workforceTrend ?? null);
    } finally {
      this.allocationLoading.set(false);
    }
  }

  public async fetchTopProjectsForPi(piPeriodId: string | null): Promise<void> {
    const topProjects = await this.fetchTopProjects(piPeriodId);
    this.pi.update((s) => ({ ...s, topProjects }));
  }

  public async fetchOverviewByBonusPeriod(bonusPeriodId: string | null): Promise<void> {
    this.overviewLoading.set(true);
    try {
      const projectTypeSlices = bonusPeriodId
        ? await this.fetchBonusComposition(bonusPeriodId)
        : [];
      this.bonusPeriod.update((s) => ({ ...s, projectTypeSlices }));
    } finally {
      this.overviewLoading.set(false);
    }
  }

  public async fetchBonusExpenditure(piPeriodId: string, country?: string | null): Promise<void> {
    this.bonusExpenditureLoading.set(true);
    try {
      const fetchReport = (filterCountry: string | null) =>
        firstValueFrom(
          this._apollo.query<GetBonusExpenditureReportResponse, GetBonusExpenditureReportVars>({
            query: GET_BONUS_EXPENDITURE_REPORT,
            variables: { filter: { piPeriodId, country: filterCountry } },
            fetchPolicy: 'network-only',
          }),
        );

      const selectedCountry = country ?? null;
      const fetchAllCountries = !selectedCountry;

      const [trendResult, reportResult, ghanaResult, rwandaResult] = await Promise.all([
        firstValueFrom(
          this._apollo.query<GetWorkforceTrendResponse, GetWorkforceTrendVars>({
            query: GET_WORKFORCE_TREND,
            variables: {
              filter: { piPeriodId, country: selectedCountry, category: null },
            },
            fetchPolicy: 'network-only',
          }),
        ),
        fetchReport(selectedCountry),
        fetchAllCountries ? fetchReport('GHANA') : Promise.resolve(null),
        fetchAllCountries ? fetchReport('RWANDA') : Promise.resolve(null),
      ]);

      this.bonusWorkforceTrend.set(trendResult.data?.workforceTrend ?? null);
      this.bonusExpenditureReport.set(reportResult.data?.bonusExpenditureReport ?? null);
      this.bonusCountryReports.set(
        fetchAllCountries
          ? [
              {
                country: 'GHANA',
                grandTotal: ghanaResult?.data?.bonusExpenditureReport?.grandTotal ?? 0,
              },
              {
                country: 'RWANDA',
                grandTotal: rwandaResult?.data?.bonusExpenditureReport?.grandTotal ?? 0,
              },
            ]
          : [],
      );
    } finally {
      this.bonusExpenditureLoading.set(false);
    }
  }

  public setActivePi(pi: { id: string; code: string } | null): void {
    const wasActive = this.pi().active !== null;
    const willBeActive = pi !== null;
    this.pi.update((s) => ({
      ...s,
      active: pi,
      totalInactivePis:
        wasActive && !willBeActive
          ? s.totalInactivePis + 1
          : !wasActive && willBeActive
            ? Math.max(0, s.totalInactivePis - 1)
            : s.totalInactivePis,
    }));
  }

  // The bonusPeriods list query returns the lightweight `BonusPeriods` GraphQL
  // type, which has no piPeriod field — only the single-item `bonusPeriod(id)`
  // query does. So the linked PI period is resolved lazily per selection.
  public async getBonusPeriodPiId(bonusPeriodId: string): Promise<string | null> {
    const { data } = await firstValueFrom(
      this._apollo.query<GetBonusPeriodResponse, GetBonusPeriodVars>({
        query: GET_BONUS_PERIOD,
        variables: { id: bonusPeriodId },
        fetchPolicy: 'network-only',
      }),
    );
    return data?.bonusPeriod?.piPeriod?.id ?? null;
  }

  public async refreshSummary(): Promise<void> {
    const summary = await this.fetchDashboardSummary();
    const activePiId =
      this.pi().allPiPeriods.find((pi) => pi.code === summary.activePiCode)?.id ?? null;
    this.pi.update((s) => ({
      ...s,
      active:
        summary.activePiCode && activePiId ? { id: activePiId, code: summary.activePiCode } : null,
      totalInactivePis: summary.totalPis - (summary.activePiCode ? 1 : 0),
    }));
  }

  private async fetchDashboardSummary(): Promise<{
    activePiCode: string | null;
    totalProjects: number;
    totalPis: number;
  }> {
    const { data } = await firstValueFrom(
      this._apollo.query<GetDashboardSummaryResponse, Record<string, never>>({
        query: GET_DASHBOARD_SUMMARY,
        fetchPolicy: 'network-only',
      }),
    );
    const s = data?.dashboardSummary;
    return {
      activePiCode: s?.activePiCode ?? null,
      totalProjects: s?.totalProjects ?? 0,
      totalPis: s?.totalPis ?? 0,
    };
  }

  private async fetchRecentPis(page: PageInput = RECENT_PI_PAGE): Promise<DashboardPiRow[]> {
    const { data } = await firstValueFrom(
      this._apollo.query<GetDashboardPiListResponse, GetDashboardPiListVars>({
        query: GET_DASHBOARD_PI_LIST,
        variables: {
          input: {
            name: '',
            status: null,
            page,
          },
        },
        fetchPolicy: 'network-only',
      }),
    );
    return (data?.piPeriods?.content ?? []).map((p) => this.toPiRow(p));
  }

  // Mirrors how "just ended PI" resolves — the most recently FINALIZED Bonus
  // Period, not whichever one happens to be ACTIVE (which is often none, since
  // that status is only ever set via an explicit manual activation action).
  private async fetchJustEndedBonusPeriod(
    page: PageInput = JUST_ENDED_BONUS_PERIOD_PAGE,
  ): Promise<BonusPeriodListItem | null> {
    const { data } = await firstValueFrom(
      this._apollo.query<ListBonusPeriodsResponse, ListBonusPeriodsVars>({
        query: LIST_BONUS_PERIODS,
        variables: { input: { status: 'FINALIZED', page } },
        fetchPolicy: 'network-only',
      }),
    );
    return data?.bonusPeriods?.content?.[0] ?? null;
  }

  private async fetchAllBonusPeriods(
    page: PageInput = ALL_PERIODS_PAGE,
  ): Promise<BonusPeriodListItem[]> {
    const { data } = await firstValueFrom(
      this._apollo.query<ListBonusPeriodsResponse, ListBonusPeriodsVars>({
        query: LIST_BONUS_PERIODS,
        variables: {
          input: {
            page,
          },
        },
        fetchPolicy: 'network-only',
      }),
    );
    return (data?.bonusPeriods?.content ?? []).filter((bp) => bp.status !== 'UPCOMING');
  }

  private async fetchBonusComposition(bonusPeriodId: string): Promise<ProjectTypeSlice[]> {
    const { data } = await firstValueFrom(
      this._apollo.query<GetBonusPeriodResponse, GetBonusPeriodVars>({
        query: GET_BONUS_PERIOD,
        variables: { id: bonusPeriodId },
        fetchPolicy: 'network-only',
      }),
    );
    return this.computeProjectTypeSlices(data?.bonusPeriod?.clientProjects ?? []);
  }

  private computeProjectTypeSlices(projects: readonly BonusPeriodProjectRef[]): ProjectTypeSlice[] {
    const countMap: Record<string, number> = {};
    for (const p of projects) {
      const raw = p.bonusEligibility ?? p.type;
      if (!raw) continue;
      const label = BONUS_ELIGIBILITY_LABELS[raw] ?? raw;
      countMap[label] = (countMap[label] ?? 0) + 1;
    }

    const knownLabels = PIE_CHART_LABEL_ORDER.filter((label) => label in countMap);
    const total = knownLabels.reduce((sum, label) => sum + countMap[label], 0) || 1;

    const exact = knownLabels.map((label) => (countMap[label] / total) * 100);
    const floored = exact.map(Math.floor);
    const deficit = 100 - floored.reduce((a, b) => a + b, 0);
    const remainders = exact.map((v, i) => ({ i, frac: v - floored[i] }));
    remainders.sort((a, b) => b.frac - a.frac);
    remainders.slice(0, deficit).forEach(({ i }) => floored[i]++);

    return knownLabels.map((label, i) => ({
      label,
      count: countMap[label],
      percentage: floored[i],
    }));
  }

  private async fetchTopProjects(piPeriodId?: string | null): Promise<TopProject[]> {
    const { data } = await firstValueFrom(
      this._apollo.query<GetTopPerformingProjectsResponse, GetTopPerformingProjectsVars>({
        query: GET_TOP_PERFORMING_PROJECTS,
        variables: { piPeriodId: piPeriodId ?? undefined },
        fetchPolicy: 'network-only',
      }),
    );
    const limit = getTopProjectsLimit(this._userService.role());
    return (data?.topPerformingProjects ?? []).slice(0, limit).map((p) => ({
      name: p.name,
      score: Math.min(100, Math.round(p.taScore)),
    }));
  }

  private async fetchAllPiPeriods(page: PageInput = ALL_PERIODS_PAGE): Promise<DashboardPiItem[]> {
    const { data } = await firstValueFrom(
      this._apollo.query<GetDashboardPiListResponse, GetDashboardPiListVars>({
        query: GET_DASHBOARD_PI_LIST,
        variables: {
          input: {
            name: '',
            status: null,
            page,
          },
        },
        fetchPolicy: 'network-only',
      }),
    );
    return (data?.piPeriods?.content ?? []).filter((pi) => pi.status !== 'UPCOMING');
  }

  private toPiRow(p: DashboardPiItem): DashboardPiRow {
    return {
      id: p.id,
      code: p.code,
      startDate: p.startDate,
      createdAt: p.createdAt ?? p.startDate,
      status: p.status,
    };
  }
}
