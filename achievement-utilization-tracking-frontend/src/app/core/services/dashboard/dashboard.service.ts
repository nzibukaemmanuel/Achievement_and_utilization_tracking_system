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
  WorkforceTrendResponseData,
  AllocationMonthTotal,
  BonusExpenditureReportData,
  BonusCountryReport,
  GetDashboardSummaryResponse,
  GetDashboardPiListResponse,
  GetDashboardPiListVars,
  GetTopPerformingProjectsResponse,
  GetTopPerformingProjectsVars,
  GetWorkforceTrendResponse,
  GetWorkforceTrendVars,
  GetBonusExpenditureReportResponse,
  GetBonusExpenditureReportVars,
  GetPiCompositionResponse,
  GetPiCompositionVars,
} from '@core/types/dashboard.types';
import type {
  BonusPeriodListItem,
  GetBonusPeriodResponse,
  GetBonusPeriodVars,
  JustEndedBonusPeriodResponse,
  ListBonusPeriodsResponse,
  ListBonusPeriodsVars,
} from '@core/types/bonus-period.types';
import type { Pi, GetJustEndedPiResponse } from '@core/types/pi.types';
import type { PageInput } from '@core/types/gql-page.types';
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
import {
  ALL_PERIODS_PAGE,
  BONUS_ELIGIBILITY_LABELS,
  PIE_CHART_LABEL_ORDER,
  RECENT_PI_PAGE,
  getTopProjectsLimit,
} from '@core/data/dashboard.data';
import { ADMIN_AND_DELIVERY_COACH, hasRole } from '@helpers/permissions';

/** The backend no longer returns monthlyTotals, so sum each month's headcount from the rows. */
function withMonthlyTotals(
  trend: WorkforceTrendResponseData | undefined,
): WorkforceTrendData | null {
  if (!trend) return null;
  const totals = new Map<string, AllocationMonthTotal>();
  for (const row of trend.rows ?? []) {
    const key = `${row.periodYear}-${row.periodMonth}`;
    const entry = totals.get(key) ?? {
      periodMonth: row.periodMonth,
      periodYear: row.periodYear,
      total: 0,
    };
    entry.total += row.headcount;
    totals.set(key, entry);
  }
  return { ...trend, monthlyTotals: [...totals.values()] };
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly _apollo = inject(Apollo);
  private readonly _userService = inject(UserService);

  public readonly loading = signal(false);
  public readonly overviewLoading = signal(false);
  private readonly _hasLoaded = signal(false);

  public readonly pi = signal<DashboardPiSummary>({
    active: null,
    totalProjects: 0,
    totalInactivePis: 0,
    recentPis: [],
    allPiPeriods: [],
    topProjects: [],
  });

  public readonly bonusPeriod = signal<DashboardBonusPeriodSummary>({
    active: null,
    allBonusPeriods: [],
    projectTypeSlices: [],
  });

  public readonly workforceTrend = signal<WorkforceTrendData | null>(null);
  public readonly allocationLoading = signal(false);
  public readonly bonusWorkforceTrend = signal<WorkforceTrendData | null>(null);
  public readonly bonusExpenditureReport = signal<BonusExpenditureReportData | null>(null);
  public readonly bonusCountryReports = signal<BonusCountryReport[]>([]);
  public readonly bonusExpenditureLoading = signal(false);

  public loadIfNeeded(): void {
    if (this._hasLoaded()) return;
    void this.load();
  }

  public async load(): Promise<void> {
    this.loading.set(true);
    try {
      const allPiPeriods = await this.fetchAllPiPeriods();
      this.pi.update((s) => ({ ...s, allPiPeriods }));

      const isAdminOrDC = hasRole(this._userService.role(), ADMIN_AND_DELIVERY_COACH);

      const [justEndedBonusPeriod, allBonusPeriods, summary, justEndedPi, recentPis] =
        await Promise.all([
          this.getJustEndedBonusPeriod().catch(() => null),
          this.fetchAllBonusPeriods(),
          isAdminOrDC ? this.fetchDashboardSummary() : Promise.resolve(null),
          isAdminOrDC ? this.getJustEndedPi().catch(() => null) : Promise.resolve(null),
          isAdminOrDC ? this.fetchRecentPis() : Promise.resolve([] as DashboardPiRow[]),
        ]);

      this.bonusPeriod.update((s) => ({
        ...s,
        active: justEndedBonusPeriod
          ? { id: justEndedBonusPeriod.id, code: justEndedBonusPeriod.code }
          : null,
        allBonusPeriods,
      }));

      if (isAdminOrDC && summary) {
        const [topProjects, projectTypeSlices] = await Promise.all([
          justEndedPi ? this.fetchTopProjects(justEndedPi.id) : Promise.resolve([]),
          justEndedBonusPeriod
            ? this.fetchBonusComposition(justEndedBonusPeriod.id)
            : Promise.resolve([]),
        ]);

        this.pi.set({
          active: justEndedPi ? { id: justEndedPi.id, code: justEndedPi.code } : null,
          totalProjects: summary.totalProjects,
          totalInactivePis: summary.totalPis - (justEndedPi ? 1 : 0),
          recentPis,
          allPiPeriods,
          topProjects,
        });
        this.bonusPeriod.update((s) => ({ ...s, projectTypeSlices }));
      }
    } finally {
      this.loading.set(false);
      this._hasLoaded.set(true);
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
      this.workforceTrend.set(withMonthlyTotals(data?.workforceTrend));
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

      this.bonusWorkforceTrend.set(withMonthlyTotals(trendResult.data?.workforceTrend));
      this.bonusExpenditureReport.set(reportResult.data?.bonusExpenditureReport ?? null);
      this.bonusCountryReports.set(
        fetchAllCountries
          ? [
              {
                country: 'GHANA',
                grandTotal: ghanaResult?.data?.bonusExpenditureReport?.grandTotal ?? 0,
                rows: ghanaResult?.data?.bonusExpenditureReport?.rows ?? [],
              },
              {
                country: 'RWANDA',
                grandTotal: rwandaResult?.data?.bonusExpenditureReport?.grandTotal ?? 0,
                rows: rwandaResult?.data?.bonusExpenditureReport?.rows ?? [],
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
    this.pi.update((s) => {
      let totalInactivePis = s.totalInactivePis;
      if (wasActive && !willBeActive) {
        totalInactivePis = s.totalInactivePis + 1;
      } else if (!wasActive && willBeActive) {
        totalInactivePis = Math.max(0, s.totalInactivePis - 1);
      }
      return { ...s, active: pi, totalInactivePis };
    });
  }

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
    const [summary, justEndedPi] = await Promise.all([
      this.fetchDashboardSummary(),
      this.getJustEndedPi().catch(() => null),
    ]);
    this.pi.update((s) => ({
      ...s,
      active: justEndedPi ? { id: justEndedPi.id, code: justEndedPi.code } : null,
      totalInactivePis: summary.totalPis - (justEndedPi ? 1 : 0),
    }));
  }

  private async fetchDashboardSummary(): Promise<{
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
      totalProjects: s?.totalProjects ?? 0,
      totalPis: s?.totalPis ?? 0,
    };
  }

  private async getJustEndedPi(): Promise<Pi | null> {
    const { data } = await firstValueFrom(
      this._apollo.query<GetJustEndedPiResponse>({
        query: GET_JUST_ENDED_PI,
        fetchPolicy: 'network-only',
      }),
    );
    return data?.justEndedPi ?? null;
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

  private async getJustEndedBonusPeriod(): Promise<BonusPeriodListItem | null> {
    const { data } = await firstValueFrom(
      this._apollo.query<JustEndedBonusPeriodResponse>({
        query: JUST_ENDED_BONUS_PERIOD,
        fetchPolicy: 'network-only',
      }),
    );
    return data?.justEndedBonusPeriod ?? null;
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
      this._apollo.query<GetPiCompositionResponse, GetPiCompositionVars>({
        query: GET_PI_COMPOSITION,
        variables: { piPeriodId: bonusPeriodId },
        fetchPolicy: 'network-only',
      }),
    );
    return this.toProjectTypeSlices(data?.piComposition?.slices ?? []);
  }

  private toProjectTypeSlices(
    slices: readonly { projectCategory: string; headcount: number; percentage: number }[],
  ): ProjectTypeSlice[] {
    const byLabel = new Map(
      slices.map((s) => [BONUS_ELIGIBILITY_LABELS[s.projectCategory] ?? s.projectCategory, s]),
    );
    return PIE_CHART_LABEL_ORDER.filter((label) => byLabel.has(label)).map((label) => {
      const slice = byLabel.get(label);
      return {
        label,
        count: slice?.headcount ?? 0,
        percentage: Math.round(slice?.percentage ?? 0),
      };
    });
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
