import { Injectable, Signal, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { PageMeta } from '@core/types/gql-page.types';
import type {
  EmployeeScoreGroup,
  IndividualMonthlyScoreLoadParams,
} from '@core/types/bonus-calculator.types';
import type {
  EmployeeMaxPercentEntry,
  GetEarnedBonusesResponse,
  GetEarnedBonusesVars,
  GetMonthlyEarnedBonusesResponse,
  GetMonthlyEarnedBonusesVars,
  MonthlyEarnedBonusItem,
  OverrideBonusCapEntry,
  OverrideBonusCapResponse,
  OverrideBonusCapVars,
  SetEmployeeMaxPercentResponse,
  SetEmployeeMaxPercentVars,
} from '@core/types/bonus-scores.types';
import { GET_INDIVIDUAL_MONTHLY_SCORES } from '@graphql/queries/bonus-calculator.queries';
import { COMPUTE_INDIVIDUAL_MONTHLY_SCORES } from '@graphql/mutations/bonus-calculator.mutations';
import {
  GET_EARNED_BONUSES,
  GET_MONTHLY_EARNED_BONUSES,
} from '@graphql/queries/bonus-scores.queries';
import {
  OVERRIDE_BONUS_CAP,
  SET_EMPLOYEE_MAX_PERCENT_OF_SALARY,
} from '@graphql/mutations/bonus-scores.mutations';

@Injectable({ providedIn: 'root' })
export class BonusCalculatorService {
  public readonly scores: Signal<EmployeeScoreGroup[]>;
  public readonly loading: Signal<boolean>;
  public readonly computing: Signal<boolean>;
  public readonly meta: Signal<PageMeta>;
  public readonly lastComputedAt: Signal<string | null>;
  public readonly maxPercentOfSalaryMap: Signal<Map<string, number>>;
  public readonly earnedBonusScoreMap: Signal<Map<string, number>>;
  public readonly earnedBonusMaxBonusMap: Signal<Map<string, number>>;
  public readonly monthlyEarnedBonuses: Signal<MonthlyEarnedBonusItem[]>;
  public readonly monthlyEarnedBonusesMeta: Signal<PageMeta>;
  public readonly monthlyLoading: Signal<boolean>;
  public readonly selectedEmployeeMonthlyBonuses: Signal<MonthlyEarnedBonusItem[]>;
  public readonly selectedEmployeeMonthlyLoading: Signal<boolean>;

  private readonly _scores = signal<EmployeeScoreGroup[]>([]);
  private readonly _loading = signal(false);
  private readonly _computing = signal(false);
  private readonly _meta = signal<PageMeta>({ totalElements: 0, totalPages: 1, currentPage: 0 });
  private readonly _lastComputedAt = signal<string | null>(null);
  private readonly _maxPercentOfSalaryMap = signal<Map<string, number>>(new Map());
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
    this.maxPercentOfSalaryMap = this._maxPercentOfSalaryMap.asReadonly();
    this.earnedBonusScoreMap = this._earnedBonusScoreMap.asReadonly();
    this.earnedBonusMaxBonusMap = this._earnedBonusMaxBonusMap.asReadonly();
    this.monthlyEarnedBonuses = this._monthlyEarnedBonuses.asReadonly();
    this.monthlyEarnedBonusesMeta = this._monthlyEarnedBonusesMeta.asReadonly();
    this.monthlyLoading = this._monthlyLoading.asReadonly();
    this.selectedEmployeeMonthlyBonuses = this._selectedEmployeeMonthlyBonuses.asReadonly();
    this.selectedEmployeeMonthlyLoading = this._selectedEmployeeMonthlyLoading.asReadonly();
  }

  public async load(params: IndividualMonthlyScoreLoadParams = {}): Promise<void> {
    this._loading.set(true);
    try {
      const { data } = await firstValueFrom(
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
              page: {
                page: (params.page ?? 1) - 1,
                pageSize: params.pageSize ?? 10,
                sortBy: 'computedAt',
                sortDirection: 'DESC',
              },
            },
          },
          fetchPolicy: 'network-only',
        }),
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

  public async loadMaxPercentOfSalaryMap(bonusPeriodId: string | null): Promise<void> {
    if (!bonusPeriodId) {
      this._maxPercentOfSalaryMap.set(new Map());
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
    const percentMap = new Map<string, number>();
    const scoreMap = new Map<string, number>();
    const maxBonusMap = new Map<string, number>();
    if (data) {
      for (const bonus of data.piEarnedBonuses.content) {
        if (bonus.maxPercentOfSalary != null) {
          percentMap.set(bonus.employee.id, bonus.maxPercentOfSalary);
        }
        scoreMap.set(bonus.employee.id, bonus.score);
        maxBonusMap.set(bonus.employee.id, bonus.maxBonus);
      }
    }
    this._maxPercentOfSalaryMap.set(percentMap);
    this._earnedBonusScoreMap.set(scoreMap);
    this._earnedBonusMaxBonusMap.set(maxBonusMap);
  }

  public async updateMaxPercentOfSalary(
    bonusPeriodId: string,
    entries: EmployeeMaxPercentEntry[],
  ): Promise<void> {
    await firstValueFrom(
      this._apollo.mutate<SetEmployeeMaxPercentResponse, SetEmployeeMaxPercentVars>({
        mutation: SET_EMPLOYEE_MAX_PERCENT_OF_SALARY,
        variables: { input: { bonusPeriodId, entries } },
      }),
    );
    await this.loadMaxPercentOfSalaryMap(bonusPeriodId);
  }

  public async loadMonthlyEarnedBonuses(params: {
    bonusPeriodId?: string | null;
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
