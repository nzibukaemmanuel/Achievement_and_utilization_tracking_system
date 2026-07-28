import { Injectable, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import type { PageMeta } from '@core/types/gql-page.types';
import type {
  EarnedBonusItem,
  EarnedBonusLoadParams,
  MonthlyEarnedBonusItem,
} from '@core/types/bonus-scores.types';
import {
  GET_EARNED_BONUSES,
  GET_MONTHLY_EARNED_BONUSES,
} from '@graphql/queries/bonus-scores.queries';
import { GET_INDIVIDUAL_MONTHLY_SCORES } from '@graphql/queries/bonus-calculator.queries';
import { COMPUTE_INDIVIDUAL_MONTHLY_SCORES } from '@graphql/mutations/bonus-calculator.mutations';

@Injectable({ providedIn: 'root' })
export class BonusScoresService {
  public readonly bonuses = signal<EarnedBonusItem[]>([]);
  public readonly bonusesLoading = signal(false);
  public readonly bonusesMeta = signal<PageMeta>({
    totalElements: 0,
    totalPages: 1,
    currentPage: 0,
  });
  public readonly monthlyEarnedBonuses = signal<MonthlyEarnedBonusItem[]>([]);
  public readonly monthlyLoading = signal(false);
  public readonly seniorityMap = signal<Map<string, string>>(new Map());
  public readonly projectMap = signal<Map<string, string>>(new Map());
  public readonly lastComputedAt = signal<string | null>(null);
  public readonly computing = signal(false);

  private readonly apollo = inject(Apollo);

  public async loadEarnedBonuses(params: EarnedBonusLoadParams = {}): Promise<void> {
    this.bonusesLoading.set(true);
    try {
      const { data } = await firstValueFrom(
        this.apollo.query({
          query: GET_EARNED_BONUSES,
          variables: {
            input: {
              bonusPeriodId: params.bonusPeriodId ?? null,
              search: params.search ?? null,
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
        this.bonuses.set(data.piEarnedBonuses.content);
        this.bonusesMeta.set(data.piEarnedBonuses.meta);
      }
    } finally {
      this.bonusesLoading.set(false);
    }
  }

  /**
   * Fetches individualMonthlyScores for the Bonus Period to extract the latest
   * project and seniority level per employee — used to enrich the bonus scores table.
   */
  public async loadEnrichmentData(bonusPeriodId: string | null): Promise<void> {
    const { data } = await firstValueFrom(
      this.apollo.query({
        query: GET_INDIVIDUAL_MONTHLY_SCORES,
        variables: {
          input: {
            bonusPeriodId,
            page: { page: 0, pageSize: 1000, sortBy: 'periodYear', sortDirection: 'ASC' },
          },
        },
        fetchPolicy: 'network-only',
      }),
    );
    if (data) {
      const seniorityMap = new Map<string, string>();
      const projectMap = new Map<string, string>();
      const sorted = [...data.individualMonthlyScores.content].sort(
        (a, b) =>
          a.primary.periodYear - b.primary.periodYear ||
          a.primary.periodMonth - b.primary.periodMonth,
      );
      let latestComputedAt: string | null = null;
      sorted.forEach((group) => {
        seniorityMap.set(group.employeeId, group.primary.seniorityLevel);
        projectMap.set(group.employeeId, group.primary.project.name);
        if (group.primary.computedAt) latestComputedAt = group.primary.computedAt;
      });
      this.seniorityMap.set(seniorityMap);
      this.projectMap.set(projectMap);
      if (latestComputedAt) this.lastComputedAt.set(latestComputedAt);
    }
  }

  public async computeScores(bonusPeriodId: string): Promise<void> {
    this.computing.set(true);
    try {
      await firstValueFrom(
        this.apollo.mutate({
          mutation: COMPUTE_INDIVIDUAL_MONTHLY_SCORES,
          variables: { bonusPeriodId },
        }),
      );
    } finally {
      this.computing.set(false);
    }
  }

  /** Loads an employee's backend-aggregated monthly earned bonuses to populate the breakdown modal. */
  public async loadMonthlyEarnedBonuses(params: {
    bonusPeriodId?: string | null;
    employeeId?: string | null;
  }): Promise<void> {
    this.monthlyLoading.set(true);
    try {
      const { data } = await firstValueFrom(
        this.apollo.query({
          query: GET_MONTHLY_EARNED_BONUSES,
          variables: {
            input: {
              bonusPeriodId: params.bonusPeriodId ?? null,
              employeeId: params.employeeId ?? null,
              page: { page: 0, pageSize: 12, sortBy: 'periodMonth', sortDirection: 'ASC' },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (data) {
        this.monthlyEarnedBonuses.set(
          data.monthlyEarnedBonuses.content.flatMap((group) => [group.primary, ...group.extras]),
        );
      }
    } finally {
      this.monthlyLoading.set(false);
    }
  }
}
