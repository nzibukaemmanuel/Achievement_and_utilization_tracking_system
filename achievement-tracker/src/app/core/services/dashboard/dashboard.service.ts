import { Injectable, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import type {
  DashboardPiItem,
  DashboardPiRow,
  TopProject,
  ProjectTypeSlice,
  WorkforceTrendData,
  GetDashboardSummaryResponse,
  GetDashboardPiListResponse,
  GetDashboardPiListVars,
  GetDashboardProjectsResponse,
  GetDashboardProjectsVars,
  GetTopPerformingProjectsResponse,
  GetTopPerformingProjectsVars,
  GetWorkforceTrendResponse,
  GetWorkforceTrendVars,
} from '@core/types/dashboard.types';
import {
  GET_DASHBOARD_SUMMARY,
  GET_DASHBOARD_PI_LIST,
  GET_DASHBOARD_PROJECTS,
  GET_TOP_PERFORMING_PROJECTS,
  GET_WORKFORCE_TREND,
} from '@graphql/queries/dashboard.queries';
import { BONUS_ELIGIBILITY_LABELS, PIE_CHART_LABEL_ORDER } from '@core/data/dashboard.data';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly apollo = inject(Apollo);

  public readonly loading = signal(false);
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

  public async load(): Promise<void> {
    this.loading.set(true);
    try {
      const [summary, recentPis, typeSlices, topProjects, allPiPeriods] = await Promise.all([
        this.fetchDashboardSummary(),
        this.fetchRecentPis(),
        this.fetchProjectTypeSlices(),
        this.fetchTopProjects(),
        this.fetchAllPiPeriods(),
      ]);

      this.justEndedPiCode.set(summary.justEndedPiCode);
      this.totalProjects.set(summary.totalProjects);
      this.totalConfigurations.set(summary.totalScoringFrameworks);
      this.totalInactivePis.set(summary.totalPis - (summary.justEndedPiCode ? 1 : 0));
      this.recentPis.set(recentPis);
      this.projectTypeSlices.set(typeSlices);
      this.topProjects.set(topProjects);
      this.allPiPeriods.set(allPiPeriods);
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

  private async fetchProjectTypeSlices(): Promise<ProjectTypeSlice[]> {
    const { data } = await firstValueFrom(
      this.apollo.query<GetDashboardProjectsResponse, GetDashboardProjectsVars>({
        query: GET_DASHBOARD_PROJECTS,
        variables: { input: { page: { page: 0, pageSize: 1000 } } },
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

    const total = projects.length || 1;
    return PIE_CHART_LABEL_ORDER.filter((label) => label in countMap).map((label) => ({
      label,
      count: countMap[label],
      percentage: Math.round((countMap[label] / total) * 100),
    }));
  }

  private async fetchTopProjects(): Promise<TopProject[]> {
    const { data } = await firstValueFrom(
      this.apollo.query<GetTopPerformingProjectsResponse, GetTopPerformingProjectsVars>({
        query: GET_TOP_PERFORMING_PROJECTS,
        variables: {},
        fetchPolicy: 'network-only',
      }),
    );
    return (data?.topPerformingProjects ?? []).slice(0, 6).map((p) => ({
      name: p.name,
      // taScore is a fraction (0–1); convert to percentage
      score: Math.min(100, Math.round(p.taScore * 100)),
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
    return data?.piPeriods?.content ?? [];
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
