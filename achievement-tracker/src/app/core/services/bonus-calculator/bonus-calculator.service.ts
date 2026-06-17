import { Injectable, Signal, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import { PageMeta } from '@core/types/gql-page.types';
import type {
  EmployeeScoreGroup,
  IndividualMonthlyScoreLoadParams,
} from '@core/types/bonus-calculator.types';
import { GET_INDIVIDUAL_MONTHLY_SCORES } from '@graphql/queries/bonus-calculator.queries';
import { COMPUTE_INDIVIDUAL_MONTHLY_SCORES } from '@graphql/mutations/bonus-calculator.mutations';

@Injectable({ providedIn: 'root' })
export class BonusCalculatorService {
  public readonly scores: Signal<EmployeeScoreGroup[]>;
  public readonly loading: Signal<boolean>;
  public readonly computing: Signal<boolean>;
  public readonly meta: Signal<PageMeta>;
  public readonly lastComputedAt: Signal<string | null>;

  private readonly _scores = signal<EmployeeScoreGroup[]>([]);
  private readonly _loading = signal(false);
  private readonly _computing = signal(false);
  private readonly _meta = signal<PageMeta>({ totalElements: 0, totalPages: 1, currentPage: 0 });
  private readonly _lastComputedAt = signal<string | null>(null);
  private readonly apollo = inject(Apollo);
  private readonly toast = inject(ToastService);

  constructor() {
    this.scores = this._scores.asReadonly();
    this.loading = this._loading.asReadonly();
    this.computing = this._computing.asReadonly();
    this.meta = this._meta.asReadonly();
    this.lastComputedAt = this._lastComputedAt.asReadonly();
  }

  public async load(params: IndividualMonthlyScoreLoadParams = {}): Promise<void> {
    this._loading.set(true);
    try {
      const { data } = await firstValueFrom(
        this.apollo.query({
          query: GET_INDIVIDUAL_MONTHLY_SCORES,
          variables: {
            input: {
              piPeriodId: params.piPeriodId ?? null,
              employeeId: params.employeeId ?? null,
              employeeName: params.employeeName ?? null,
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
                pageSize: 10,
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
    } catch {
      this.toast.error('Failed to load monthly scores.');
    } finally {
      this._loading.set(false);
    }
  }

  public async compute(piPeriodId: string): Promise<void> {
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
}
