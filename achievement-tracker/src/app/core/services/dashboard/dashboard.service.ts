import { Injectable, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { UserService } from '@core/services/user/user.service';
import type {
  DashboardPiItem,
  DashboardPiRow,
  TopProject,
  ProjectTypeSlice,
  WorkforceTrendData,
  BonusExpenditureReportData,
  GetDashboardSummaryResponse,
  GetDashboardPiListResponse,
  GetDashboardPiListVars,
  GetDashboardProjectsResponse,
  GetDashboardProjectsVars,
  GetTopPerformingProjectsResponse,
  GetTopPerformingProjectsVars,
  GetWorkforceTrendResponse,
  GetWorkforceTrendVars,
  GetBonusExpenditureReportResponse,
  GetBonusExpenditureReportVars,
} from '@core/types/dashboard.types';
import {
  GET_DASHBOARD_SUMMARY,
  GET_DASHBOARD_PI_LIST,
  GET_DASHBOARD_PROJECTS,
  GET_TOP_PERFORMING_PROJECTS,
  GET_WORKFORCE_TREND,
  GET_BONUS_EXPENDITURE_REPORT,
} from '@graphql/queries/dashboard.queries';
import { BONUS_ELIGIBILITY_LABELS, PIE_CHART_LABEL_ORDER } from '@core/data/dashboard.data';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly apollo = inject(Apollo);
  private readonly userService = inject(UserService);

  public readonly loading = signal(false);
  public readonly overviewLoading = signal(false);
  public readonly justEndedPiCode = signal<string | null>(null);
  public readonly totalProjects = signal(0);
  public readonly totalInactivePis = signal(0);
  public readonly totalConfigurations = signal(0);
  public readonly recentPis = signal<DashboardPiRow[]>([]);
  public readonly topProjects = signal<TopProject[]>([]);
  public readonly projectTypeSlices = signal<ProjectTypeSlice[]>([]);
  public readonly allPiPeriods = signal<DashboardPiItem[]>([]);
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
      this.allPiPeriods.set(allPiPeriods);

      if (this.userService.role() !== 'STAFFING_TEAM') {
        const [summary, recentPis, topProjects] = await Promise.all([
          this.fetchDashboardSummary(),
          this.fetchRecentPis(),
          this.fetchTopProjects(),
        ]);

        const activePiId =
          this.allPiPeriods().find((pi) => pi.code === summary.justEndedPiCode)?.id ?? null;
        const typeSlices = await this.fetchProjectTypeSlices(activePiId);

        this.justEndedPiCode.set(summary.justEndedPiCode);
        this.totalProjects.set(summary.totalProjects);
        this.totalConfigurations.set(summary.totalScoringFrameworks);
        this.totalInactivePis.set(summary.totalPis - (summary.justEndedPiCode ? 1 : 0));
        this.recentPis.set(recentPis);
        this.projectTypeSlices.set(typeSlices);
        this.topProjects.set(topProjects);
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
        this.apollo.query<GetWorkforceTrendResponse, GetWorkforceTrendVars>({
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

  public async fetchOverviewByPi(piPeriodId: string | null): Promise<void> {
    this.overviewLoading.set(true);
    try {
      const [topProjects, typeSlices] = await Promise.all([
        this.fetchTopProjects(piPeriodId),
        this.fetchProjectTypeSlices(piPeriodId),
      ]);
      this.topProjects.set(topProjects);
      this.projectTypeSlices.set(typeSlices);
    } finally {
      this.overviewLoading.set(false);
    }
  }

  public async fetchBonusExpenditure(piPeriodId: string, country?: string | null): Promise<void> {
    this.bonusExpenditureLoading.set(true);
    try {
      const fetchReport = (filterCountry: string | null) =>
        firstValueFrom(
          this.apollo.query<GetBonusExpenditureReportResponse, GetBonusExpenditureReportVars>({
            query: GET_BONUS_EXPENDITURE_REPORT,
            variables: { filter: { piPeriodId, country: filterCountry } },
            fetchPolicy: 'network-only',
          }),
        );

      const selectedCountry = country ?? null;
      const fetchAllCountries = !selectedCountry;

      const [trendResult, reportResult, ghanaResult, rwandaResult] = await Promise.all([
        firstValueFrom(
          this.apollo.query<GetWorkforceTrendResponse, GetWorkforceTrendVars>({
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

  public setActivePiCode(code: string | null): void {
    const wasActive = this.justEndedPiCode() !== null;
    const willBeActive = code !== null;
    this.justEndedPiCode.set(code);
    if (wasActive && !willBeActive) {
      this.totalInactivePis.update((v) => v + 1);
    } else if (!wasActive && willBeActive) {
      this.totalInactivePis.update((v) => Math.max(0, v - 1));
    }
  }

  public async refreshSummary(): Promise<void> {
    const summary = await this.fetchDashboardSummary();
    this.justEndedPiCode.set(summary.justEndedPiCode);
    this.totalInactivePis.set(summary.totalPis - (summary.justEndedPiCode ? 1 : 0));
  }

  private async fetchDashboardSummary(): Promise<{
    justEndedPiCode: string | null;
    totalProjects: number;
    totalScoringFrameworks: number;
    totalPis: number;
  }> {
    const { data } = await firstValueFrom(
      this.apollo.query<GetDashboardSummaryResponse, Record<string, never>>({
        query: GET_DASHBOARD_SUMMARY,
        fetchPolicy: 'network-only',
      }),
    );
    const s = data?.dashboardSummary;
    return {
      justEndedPiCode: s?.activePiCode ?? null,
      totalProjects: s?.totalProjects ?? 0,
      totalScoringFrameworks: s?.totalScoringFrameworks ?? 0,
      totalPis: s?.totalPis ?? 0,
    };
  }

  private async fetchRecentPis(): Promise<DashboardPiRow[]> {
    const { data } = await firstValueFrom(
      this.apollo.query<GetDashboardPiListResponse, GetDashboardPiListVars>({
        query: GET_DASHBOARD_PI_LIST,
        variables: {
          input: {
            name: '',
            status: null,
            page: { page: 0, pageSize: 5, sortBy: 'startDate', sortDirection: 'DESC' },
          },
        },
        fetchPolicy: 'network-only',
      }),
    );
    return (data?.piPeriods?.content ?? []).map((p) => this.toPiRow(p));
  }

  private async fetchProjectTypeSlices(piPeriodId: string | null): Promise<ProjectTypeSlice[]> {
    const { data } = await firstValueFrom(
      this.apollo.query<GetDashboardProjectsResponse, GetDashboardProjectsVars>({
        query: GET_DASHBOARD_PROJECTS,
        variables: {
          input: {
            page: { page: 0, pageSize: 1000 },
            ...(piPeriodId ? { filter: { periodId: piPeriodId } } : {}),
          },
        },
        fetchPolicy: 'network-only',
      }),
    );

    const projects = data?.projects?.content ?? [];
    const countMap: Record<string, number> = {};
    for (const p of projects) {
      const raw = p.bonusEligibility ?? p.type;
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
      this.apollo.query<GetTopPerformingProjectsResponse, GetTopPerformingProjectsVars>({
        query: GET_TOP_PERFORMING_PROJECTS,
        variables: { piPeriodId: piPeriodId ?? undefined },
        fetchPolicy: 'network-only',
      }),
    );
    return (data?.topPerformingProjects ?? []).slice(0, 6).map((p) => ({
      name: p.name,
      score: Math.min(100, Math.round(p.taScore)),
    }));
  }

  private async fetchAllPiPeriods(): Promise<DashboardPiItem[]> {
    const { data } = await firstValueFrom(
      this.apollo.query<GetDashboardPiListResponse, GetDashboardPiListVars>({
        query: GET_DASHBOARD_PI_LIST,
        variables: {
          input: {
            name: '',
            status: null,
            page: { page: 0, pageSize: 100, sortBy: 'startDate', sortDirection: 'DESC' },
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
