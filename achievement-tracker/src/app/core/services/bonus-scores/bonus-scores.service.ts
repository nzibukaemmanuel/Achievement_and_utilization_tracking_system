import { Injectable, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import type { PageMeta } from '@core/types/gql-page.types';
import type { PiEarnedBonusItem, PiEarnedBonusLoadParams } from '@core/types/bonus-scores.types';
import type { EmployeeScoreGroup } from '@core/types/bonus-calculator.types';
import { GET_PI_EARNED_BONUSES } from '@graphql/queries/bonus-scores.queries';
import { GET_INDIVIDUAL_MONTHLY_SCORES } from '@graphql/queries/bonus-calculator.queries';
import { COMPUTE_INDIVIDUAL_MONTHLY_SCORES } from '@graphql/mutations/bonus-calculator.mutations';

@Injectable({ providedIn: 'root' })
export class BonusScoresService {
  private readonly _piBonuses = signal<PiEarnedBonusItem[]>([]);
  public readonly piBonuses = this._piBonuses.asReadonly();

  private readonly _piLoading = signal(false);
  public readonly piLoading = this._piLoading.asReadonly();

  private readonly _piMeta = signal<PageMeta>({ totalElements: 0, totalPages: 1, currentPage: 0 });
  public readonly piMeta = this._piMeta.asReadonly();

  private readonly _monthlyGroups = signal<EmployeeScoreGroup[]>([]);
  public readonly monthlyGroups = this._monthlyGroups.asReadonly();

  private readonly _monthlyLoading = signal(false);
  public readonly monthlyLoading = this._monthlyLoading.asReadonly();

  private readonly _seniorityMap = signal<Map<string, string>>(new Map());
  public readonly seniorityMap = this._seniorityMap.asReadonly();

  private readonly _projectMap = signal<Map<string, string>>(new Map());
  public readonly projectMap = this._projectMap.asReadonly();

  private readonly _lastComputedAt = signal<string | null>(null);
  public readonly lastComputedAt = this._lastComputedAt.asReadonly();

  private readonly _computing = signal(false);
  public readonly computing = this._computing.asReadonly();

  private readonly apollo = inject(Apollo);
  private readonly toast = inject(ToastService);

  public async loadPiBonuses(params: PiEarnedBonusLoadParams = {}): Promise<void> {
    this._piLoading.set(true);
    try {
      const { data } = await firstValueFrom(
        this.apollo.query({
          query: GET_PI_EARNED_BONUSES,
          variables: {
            input: {
              piPeriodId: params.piPeriodId ?? null,
              page: {
                page: (params.page ?? 1) - 1,
                pageSize: 10,
                sortBy: 'amount',
                sortDirection: 'DESC',
              },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (data) {
        this._piBonuses.set(data.piEarnedBonuses.content);
        this._piMeta.set(data.piEarnedBonuses.meta);
      }
    } catch {
      this.toast.error('Failed to load bonus scores.');
    } finally {
      this._piLoading.set(false);
    }
  }

  /**
   * Fetches individualMonthlyScores for the PI period to extract the latest
   * project and seniority level per employee — used to enrich the bonus scores table.
   */
  public async loadEnrichmentData(piPeriodId: string | null): Promise<void> {
    if (!piPeriodId) return;
    try {
      const { data } = await firstValueFrom(
        this.apollo.query({
          query: GET_INDIVIDUAL_MONTHLY_SCORES,
          variables: {
            input: {
              piPeriodId,
              page: { page: 0, pageSize: 1000, sortBy: 'periodYear', sortDirection: 'ASC' },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (data) {
        const seniorityMap = new Map<string, string>();
        const projectMap = new Map<string, string>();
        const sorted = [...data.individualMonthlyScores.content].sort((a, b) => {
          const yearDiff = a.primary.periodYear - b.primary.periodYear;
          return yearDiff !== 0 ? yearDiff : a.primary.periodMonth - b.primary.periodMonth;
        });
        let latestComputedAt: string | null = null;
        sorted.forEach((group) => {
          seniorityMap.set(group.employeeId, group.primary.seniorityLevel);
          projectMap.set(group.employeeId, group.primary.project.name);
          if (group.primary.computedAt) latestComputedAt = group.primary.computedAt;
        });
        this._seniorityMap.set(seniorityMap);
        this._projectMap.set(projectMap);
        if (latestComputedAt) this._lastComputedAt.set(latestComputedAt);
      }
    } catch {
      // best-effort enrichment — silently ignore
    }
  }

  public async computeScores(piPeriodId: string): Promise<void> {
    this._computing.set(true);
    try {
      await firstValueFrom(
        this.apollo.mutate({
          mutation: COMPUTE_INDIVIDUAL_MONTHLY_SCORES,
          variables: { piPeriodId },
        }),
      );
    } finally {
      this._computing.set(false);
    }
  }

  /** Loads monthly score groups for a single employee to populate the detail modal. */
  public async loadMonthlyGroups(params: {
    piPeriodId?: string | null;
    employeeId?: string | null;
  }): Promise<void> {
    this._monthlyLoading.set(true);
    try {
      const { data } = await firstValueFrom(
        this.apollo.query({
          query: GET_INDIVIDUAL_MONTHLY_SCORES,
          variables: {
            input: {
              piPeriodId: params.piPeriodId ?? null,
              employeeId: params.employeeId ?? null,
              page: { page: 0, pageSize: 12, sortBy: 'periodMonth', sortDirection: 'ASC' },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (data) {
        this._monthlyGroups.set(data.individualMonthlyScores.content);
      }
    } catch {
      this.toast.error('Failed to load monthly bonus breakdown.');
    } finally {
      this._monthlyLoading.set(false);
    }
  }
}
