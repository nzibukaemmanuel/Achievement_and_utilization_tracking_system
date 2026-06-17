import { Injectable, Signal, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import type {
  DashboardPiItem,
  DashboardPiRow,
  TopProject,
  ProjectTypeSlice,
  GetDashboardSummaryResponse,
  GetDashboardPiListResponse,
  GetDashboardPiListVars,
  GetDashboardProjectsResponse,
  GetDashboardProjectsVars,
  GetTopPerformingProjectsResponse,
  GetTopPerformingProjectsVars,
} from '@core/types/dashboard.types';
import {
  GET_DASHBOARD_SUMMARY,
  GET_DASHBOARD_PI_LIST,
  GET_DASHBOARD_PROJECTS,
  GET_TOP_PERFORMING_PROJECTS,
} from '@graphql/queries/dashboard.queries';
import { BONUS_ELIGIBILITY_LABELS, PIE_CHART_LABEL_ORDER } from '@core/data/dashboard.data';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly apollo = inject(Apollo);

  private readonly _loading = signal(false);
  private readonly _activePiCode = signal<string | null>(null);
  private readonly _totalProjects = signal(0);
  private readonly _totalInactivePis = signal(0);
  private readonly _totalConfigurations = signal(0);
  private readonly _recentPis = signal<DashboardPiRow[]>([]);
  private readonly _topProjects = signal<TopProject[]>([]);
  private readonly _projectTypeSlices = signal<ProjectTypeSlice[]>([]);

  public readonly loading: Signal<boolean> = this._loading.asReadonly();
  public readonly activePiCode: Signal<string | null> = this._activePiCode.asReadonly();
  public readonly totalProjects: Signal<number> = this._totalProjects.asReadonly();
  public readonly totalInactivePis: Signal<number> = this._totalInactivePis.asReadonly();
  public readonly totalConfigurations: Signal<number> = this._totalConfigurations.asReadonly();
  public readonly recentPis: Signal<DashboardPiRow[]> = this._recentPis.asReadonly();
  public readonly topProjects: Signal<TopProject[]> = this._topProjects.asReadonly();
  public readonly projectTypeSlices: Signal<ProjectTypeSlice[]> =
    this._projectTypeSlices.asReadonly();

  public async load(): Promise<void> {
    this._loading.set(true);
    try {
      const [summary, recentPis, typeSlices, topProjects] = await Promise.all([
        this.fetchDashboardSummary(),
        this.fetchRecentPis(),
        this.fetchProjectTypeSlices(),
        this.fetchTopProjects(),
      ]);

      this._activePiCode.set(summary.activePiCode);
      this._totalProjects.set(summary.totalProjects);
      this._totalConfigurations.set(summary.totalScoringFrameworks);
      this._totalInactivePis.set(summary.totalPis - (summary.activePiCode ? 1 : 0));
      this._recentPis.set(recentPis);
      this._projectTypeSlices.set(typeSlices);
      this._topProjects.set(topProjects);
    } catch {
      // Apollo errorLink handles the toast
    } finally {
      this._loading.set(false);
    }
  }

  private async fetchDashboardSummary(): Promise<{
    activePiCode: string | null;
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
      activePiCode: s?.activePiCode ?? null,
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
      name: p.projectName,
      // taScore is a fraction (0–1); convert to percentage
      score: Math.min(100, Math.round(p.taScore * 100)),
    }));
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
