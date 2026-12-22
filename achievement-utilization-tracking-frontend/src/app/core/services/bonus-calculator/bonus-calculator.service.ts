import { Injectable, Signal, computed, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { PageMeta } from '@core/types/gql-page.types';
import type {
  BonusComputeSkip,
  EmployeeScoreGroup,
  GetBonusComputeSkipsResponse,
  GetBonusComputeSkipsVars,
  IndividualMonthlyScoreLoadParams,
} from '@core/types/bonus-calculator.types';
import type {
  GetEarnedBonusesResponse,
  GetEarnedBonusesVars,
  GetMonthlyEarnedBonusesResponse,
  GetMonthlyEarnedBonusesVars,
  MonthlyEarnedBonusItem,
  OverrideBonusCapEntry,
  OverrideBonusCapResponse,
  OverrideBonusCapVars,
} from '@core/types/bonus-scores.types';
import {
  GET_BONUS_COMPUTE_SKIPS,
  GET_INDIVIDUAL_MONTHLY_SCORES,
} from '@graphql/queries/bonus-calculator.queries';
import { groupBonusSkips } from '@helpers/bonus-skips.utils';
import { COMPUTE_INDIVIDUAL_MONTHLY_SCORES } from '@graphql/mutations/bonus-calculator.mutations';
import {
  GET_EARNED_BONUSES,
  GET_MONTHLY_EARNED_BONUSES,
} from '@graphql/queries/bonus-scores.queries';
import { OVERRIDE_BONUS_CAP } from '@graphql/mutations/bonus-scores.mutations';

/** The API rejects pages larger than this. */
const MAX_PAGE_SIZE = 100;

@Injectable({ providedIn: 'root' })
export class BonusCalculatorService {
  public readonly scores: Signal<EmployeeScoreGroup[]>;
  public readonly loading: Signal<boolean>;
  public readonly computing: Signal<boolean>;
  public readonly meta: Signal<PageMeta>;
  public readonly lastComputedAt: Signal<string | null>;
  public readonly earnedBonusScoreMap: Signal<Map<string, number>>;
  public readonly earnedBonusMaxBonusMap: Signal<Map<string, number>>;
  public readonly monthlyEarnedBonuses: Signal<MonthlyEarnedBonusItem[]>;
  public readonly monthlyEarnedBonusesMeta: Signal<PageMeta>;
  public readonly monthlyLoading: Signal<boolean>;
  public readonly selectedEmployeeMonthlyBonuses: Signal<MonthlyEarnedBonusItem[]>;
  public readonly selectedEmployeeMonthlyLoading: Signal<boolean>;
  /** Rows the last calculation skipped for the selected bonus period, with the reason for each. */
  public readonly skips: Signal<BonusComputeSkip[]>;
  /** How many rows the skipped-rows page lists: skips grouped per employee, project and reason, not one per month. */
  public readonly skipCount: Signal<number>;
  /** Every skipped record the backend reports for the period (`meta.totalElements`), one per month. */
  public readonly skipTotal: Signal<number>;

  private readonly _skips = signal<BonusComputeSkip[]>([]);
  private readonly _skipTotal = signal(0);
  private readonly _scores = signal<EmployeeScoreGroup[]>([]);
  private readonly _loading = signal(false);
  private readonly _computing = signal(false);
  private readonly _meta = signal<PageMeta>({ totalElements: 0, totalPages: 1, currentPage: 0 });
  private readonly _lastComputedAt = signal<string | null>(null);
  private readonly _earnedBonusScoreMap = signal<Map<string, number>>(new Map());
  private readonly _earnedBonusMaxBonusMap = signal<Map<string, number>>(new Map());
  private readonly _monthlyEarnedBonuses = signal<MonthlyEarnedBonusItem[]>([]);
  private readonly _monthlyEarnedBonusesMeta = signal<PageMeta>({
    totalElements: 0,
    totalPages: 1,
    currentPage: 0,
  });
  private readonly _monthlyLoading = signal(false);
  private readonly _selectedEmployeeMonthlyBonuses = signal<MonthlyEarnedBonusItem[]>([]);
  private readonly _selectedEmployeeMonthlyLoading = signal(false);
  private readonly _apollo = inject(Apollo);

  constructor() {
    this.scores = this._scores.asReadonly();
    this.loading = this._loading.asReadonly();
    this.computing = this._computing.asReadonly();
    this.meta = this._meta.asReadonly();
    this.lastComputedAt = this._lastComputedAt.asReadonly();
    this.earnedBonusScoreMap = this._earnedBonusScoreMap.asReadonly();
    this.earnedBonusMaxBonusMap = this._earnedBonusMaxBonusMap.asReadonly();
    this.monthlyEarnedBonuses = this._monthlyEarnedBonuses.asReadonly();
    this.monthlyEarnedBonusesMeta = this._monthlyEarnedBonusesMeta.asReadonly();
    this.monthlyLoading = this._monthlyLoading.asReadonly();
    this.selectedEmployeeMonthlyBonuses = this._selectedEmployeeMonthlyBonuses.asReadonly();
    this.selectedEmployeeMonthlyLoading = this._selectedEmployeeMonthlyLoading.asReadonly();
    this.skips = this._skips.asReadonly();
    this.skipCount = computed(() => groupBonusSkips(this._skips()).length);
    this.skipTotal = this._skipTotal.asReadonly();
  }

  /** Loads every skipped row for the period. A failure leaves the list empty instead of breaking the page. */
  public async loadSkips(bonusPeriodId: string | null): Promise<void> {
    if (!bonusPeriodId) {
      this._skips.set([]);
      this._skipTotal.set(0);
      return;
    }
    try {
      const first = await this.fetchSkipsPage(bonusPeriodId, 0);
      const remaining = await Promise.all(
        Array.from({ length: Math.max(first.meta.totalPages - 1, 0) }, (_, i) =>
          this.fetchSkipsPage(bonusPeriodId, i + 1),
        ),
      );
      this._skips.set([first, ...remaining].flatMap((p) => p.content));
      this._skipTotal.set(first.meta.totalElements);
    } catch {
      this._skips.set([]);
      this._skipTotal.set(0);
    }
  }

  private async fetchSkipsPage(
    bonusPeriodId: string,
    page: number,
  ): Promise<GetBonusComputeSkipsResponse['bonusComputeSkips']> {
    const { data } = await firstValueFrom(
      this._apollo.query<GetBonusComputeSkipsResponse, GetBonusComputeSkipsVars>({
        query: GET_BONUS_COMPUTE_SKIPS,
        variables: { bonusPeriodId, page: { page, pageSize: MAX_PAGE_SIZE } },
        fetchPolicy: 'network-only',
      }),
    );
    if (!data) throw new Error('No skipped rows data returned');
    return data.bonusComputeSkips;
  }

  private _queryScores(params: IndividualMonthlyScoreLoadParams, page: number, pageSize: number) {
    return firstValueFrom(
      this._apollo.query({
        query: GET_INDIVIDUAL_MONTHLY_SCORES,
        variables: {
          input: {
            bonusPeriodId: params.bonusPeriodId ?? null,
            employeeId: params.employeeId ?? null,
            search: params.search ?? null,
            projectId: params.projectId ?? null,
            seniorityLevel: params.seniorityLevel ?? null,
            periodMonth: params.periodMonth ?? null,
            periodYear: params.periodYear ?? null,
            minCapacityPercent: params.minCapacityPercent ?? null,
            maxCapacityPercent: params.maxCapacityPercent ?? null,
            minScore: params.minScore ?? null,
            maxScore: params.maxScore ?? null,
            page: { page, pageSize, sortBy: 'computedAt', sortDirection: 'DESC' },
          },
        },
        fetchPolicy: 'network-only',
      }),
    );
  }

  public async load(params: IndividualMonthlyScoreLoadParams = {}): Promise<void> {
    this._loading.set(true);
    try {
      const { data } = await this._queryScores(
        params,
        (params.page ?? 1) - 1,
        params.pageSize ?? 10,
      );
      if (data) {
        this._scores.set(data.individualMonthlyScores.content);
        this._meta.set(data.individualMonthlyScores.meta);
        const first = data.individualMonthlyScores.content[0]?.primary.computedAt;
        if (first) this._lastComputedAt.set(first);
      }
    } finally {
      this._loading.set(false);
    }
  }

  /**
   * Loads every page of scores matching the params, so they can be filtered by country and
   * paginated in the browser (the API has no country filter). The page meta is left untouched.
   */
  public async loadAll(params: IndividualMonthlyScoreLoadParams = {}): Promise<void> {
    this._loading.set(true);
    try {
      const items: EmployeeScoreGroup[] = [];
      let page = 0;
      let totalPages = 1;
      do {
        // Each page is needed before the next one is requested, so they are fetched in order.
        // eslint-disable-next-line no-await-in-loop
        const { data } = await this._queryScores(params, page, MAX_PAGE_SIZE);
        if (!data) return;
        items.push(...data.individualMonthlyScores.content);
        totalPages = data.individualMonthlyScores.meta.totalPages;
        page++;
      } while (page < totalPages);
      this._scores.set(items);
      const first = items[0]?.primary.computedAt;
      if (first) this._lastComputedAt.set(first);
    } finally {
      this._loading.set(false);
    }
  }

  public async compute(bonusPeriodId: string): Promise<void> {
    this._computing.set(true);
    try {
      await firstValueFrom(
        this._apollo.mutate({
          mutation: COMPUTE_INDIVIDUAL_MONTHLY_SCORES,
          variables: { bonusPeriodId },
        }),
      );
    } finally {
      this._computing.set(false);
    }
  }

  public async loadEarnedBonusMaps(bonusPeriodId: string | null): Promise<void> {
    if (!bonusPeriodId) {
      this._earnedBonusScoreMap.set(new Map());
      this._earnedBonusMaxBonusMap.set(new Map());
      return;
    }
    const { data } = await firstValueFrom(
      this._apollo.query<GetEarnedBonusesResponse, GetEarnedBonusesVars>({
        query: GET_EARNED_BONUSES,
        variables: {
          input: {
            bonusPeriodId,
            page: { page: 0, pageSize: 1000, sortBy: 'score', sortDirection: 'DESC' },
          },
        },
        fetchPolicy: 'network-only',
      }),
    );
    const scoreMap = new Map<string, number>();
    const maxBonusMap = new Map<string, number>();
    if (data) {
      for (const bonus of data.piEarnedBonuses.content) {
        scoreMap.set(bonus.employee.id, bonus.score);
        maxBonusMap.set(bonus.employee.id, bonus.maxBonus);
      }
    }
    this._earnedBonusScoreMap.set(scoreMap);
    this._earnedBonusMaxBonusMap.set(maxBonusMap);
  }

  public async loadMonthlyEarnedBonuses(params: {
    bonusPeriodId?: string | null;
    periodMonth?: number | null;
    page?: number;
    pageSize?: number;
  }): Promise<void> {
    this._monthlyLoading.set(true);
    try {
      const { data } = await firstValueFrom(
        this._apollo.query<GetMonthlyEarnedBonusesResponse, GetMonthlyEarnedBonusesVars>({
          query: GET_MONTHLY_EARNED_BONUSES,
          variables: {
            input: {
              employeeId: null,
              bonusPeriodId: params.bonusPeriodId ?? null,
              periodMonth: params.periodMonth ?? null,
              page: {
                page: (params.page ?? 1) - 1,
                pageSize: params.pageSize ?? 100,
                sortBy: 'employeeId',
                sortDirection: 'ASC',
              },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (data) {
        this._monthlyEarnedBonuses.set(
          data.monthlyEarnedBonuses.content.flatMap((group) => [group.primary, ...group.extras]),
        );
        this._monthlyEarnedBonusesMeta.set(data.monthlyEarnedBonuses.meta);
      }
    } finally {
      this._monthlyLoading.set(false);
    }
  }

  /**
   * Loads every page of monthly earned bonuses for the period, so they can be searched and
   * paginated in the browser (the API has no name search). The page meta is left untouched.
   */
  public async loadAllMonthlyEarnedBonuses(params: {
    bonusPeriodId?: string | null;
    periodMonth?: number | null;
  }): Promise<void> {
    this._monthlyLoading.set(true);
    try {
      const items: MonthlyEarnedBonusItem[] = [];
      let page = 0;
      let totalPages = 1;
      do {
        // Each page is needed before the next one is requested, so they are fetched in order.
        // eslint-disable-next-line no-await-in-loop
        const { data } = await firstValueFrom(
          this._apollo.query<GetMonthlyEarnedBonusesResponse, GetMonthlyEarnedBonusesVars>({
            query: GET_MONTHLY_EARNED_BONUSES,
            variables: {
              input: {
                employeeId: null,
                bonusPeriodId: params.bonusPeriodId ?? null,
                periodMonth: params.periodMonth ?? null,
                page: { page, pageSize: MAX_PAGE_SIZE, sortBy: 'employeeId', sortDirection: 'ASC' },
              },
            },
            fetchPolicy: 'network-only',
          }),
        );
        if (!data) return;
        items.push(
          ...data.monthlyEarnedBonuses.content.flatMap((group) => [group.primary, ...group.extras]),
        );
        totalPages = data.monthlyEarnedBonuses.meta.totalPages;
        page++;
      } while (page < totalPages);
      this._monthlyEarnedBonuses.set(items);
    } finally {
      this._monthlyLoading.set(false);
    }
  }

  public async loadSelectedEmployeeMonthlyBonuses(params: {
    employeeId: string;
    bonusPeriodId?: string | null;
  }): Promise<void> {
    this._selectedEmployeeMonthlyLoading.set(true);
    try {
      const { data } = await firstValueFrom(
        this._apollo.query<GetMonthlyEarnedBonusesResponse, GetMonthlyEarnedBonusesVars>({
          query: GET_MONTHLY_EARNED_BONUSES,
          variables: {
            input: {
              employeeId: params.employeeId,
              bonusPeriodId: params.bonusPeriodId ?? null,
              page: { page: 0, pageSize: 100, sortBy: 'employeeId', sortDirection: 'ASC' },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (data) {
        this._selectedEmployeeMonthlyBonuses.set(
          data.monthlyEarnedBonuses.content.flatMap((group) => [group.primary, ...group.extras]),
        );
      }
    } finally {
      this._selectedEmployeeMonthlyLoading.set(false);
    }
  }

  public async overrideBonusCap(
    bonusPeriodId: string,
    entries: OverrideBonusCapEntry[],
  ): Promise<void> {
    await firstValueFrom(
      this._apollo.mutate<OverrideBonusCapResponse, OverrideBonusCapVars>({
        mutation: OVERRIDE_BONUS_CAP,
        variables: { input: { bonusPeriodId, entries } },
      }),
    );
  }
}
