import { Injectable, Signal, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import {
  ScoringFramework,
  ScoringFrameworkDetail,
} from '@configurations/types/scoring-framework.types';
import { ToastService } from '@core/services/toast/toast.service';
import {
  GET_SCORING_FRAMEWORKS,
  GET_SCORING_FRAMEWORK,
} from '@graphql/queries/configuration.queries';
import {
  CREATE_SCORING_FRAMEWORK,
  UPDATE_SCORING_FRAMEWORK,
  DELETE_SCORING_FRAMEWORK,
  ACTIVATE_SCORING_FRAMEWORK,
} from '@graphql/mutations/configuration.mutations';
import {
  type GetScoringFrameworksResponse,
  type GetScoringFrameworkResponse,
  type GetScoringFrameworkVars,
  type CreateScoringFrameworkResponse,
  type UpdateScoringFrameworkResponse,
  type DeleteScoringFrameworkResponse,
  type ActivateScoringFrameworkResponse,
  type ActivateScoringFrameworkVars,
  type CreateScoringFrameworkVars,
  type UpdateScoringFrameworkVars,
  type DeleteScoringFrameworkVars,
  type GqlScoringFramework,
} from '@core/types/configuration.types';

@Injectable({ providedIn: 'root' })
export class ScoringFrameworksService {
  public readonly frameworks: Signal<ScoringFramework[]>;
  public readonly loading: Signal<boolean>;

  private readonly _frameworks = signal<ScoringFramework[]>([]);
  private readonly _loading = signal(false);
  private readonly apollo = inject(Apollo);
  private readonly toast = inject(ToastService);

  constructor() {
    this.frameworks = this._frameworks.asReadonly();
    this.loading = this._loading.asReadonly();
    this.load();
  }

  public load(): void {
    this._loading.set(true);
    firstValueFrom(
      this.apollo.query<GetScoringFrameworksResponse>({
        query: GET_SCORING_FRAMEWORKS,
        variables: { page: { page: 0, pageSize: 1000, sortBy: 'isActive', sortDirection: 'DESC' } },
        fetchPolicy: 'network-only',
      }),
    )
      .then(({ data }) => {
        if (!data) return;
        this._frameworks.set(data.scoringFrameworks.content.map((f) => this.mapFramework(f)));
      })
      .catch(() => {
        this.toast.error('Failed to load scoring frameworks.');
      })
      .finally(() => this._loading.set(false));
  }

  public async add(name: string, weights: ScoringFramework['weights']): Promise<void> {
    const metrics = Object.entries(weights).map(([metricId, weight]) => ({
      metricId,
      weight,
    }));

    const result = await firstValueFrom(
      this.apollo.mutate<CreateScoringFrameworkResponse, CreateScoringFrameworkVars>({
        mutation: CREATE_SCORING_FRAMEWORK,
        variables: { input: { name, metrics } },
      }),
    );

    if (!result.data?.createScoringFramework) {
      throw new Error('Failed to create scoring framework.');
    }

    this._frameworks.update((list) => [
      ...list,
      this.mapFramework(result.data!.createScoringFramework),
    ]);
  }

  public async getById(id: string): Promise<ScoringFrameworkDetail> {
    const { data } = await firstValueFrom(
      this.apollo.query<GetScoringFrameworkResponse, GetScoringFrameworkVars>({
        query: GET_SCORING_FRAMEWORK,
        variables: { id },
        fetchPolicy: 'network-only',
      }),
    );
    const gql = data!.scoringFramework;
    return {
      id: gql.id,
      name: gql.name,
      status: gql.isActive ? 'Active' : 'Deactivated',
      metrics: (gql.metricConfigurations ?? []).map((mc) => ({
        name: mc.metric.name,
        weight: mc.weight,
      })),
      piCodes: (gql.piPeriods ?? []).map((p) => p.code),
    };
  }

  public async activate(id: string): Promise<void> {
    const result = await firstValueFrom(
      this.apollo.mutate<ActivateScoringFrameworkResponse, ActivateScoringFrameworkVars>({
        mutation: ACTIVATE_SCORING_FRAMEWORK,
        variables: { id },
      }),
    );
    if (result.data?.activateScoringFramework) {
      const updated = this.mapFramework(result.data.activateScoringFramework);
      this._frameworks.update((list) =>
        list.map((f) => {
          if (f.id === id) return updated;
          if (f.status === 'Active') return { ...f, status: 'Deactivated' as const };
          return f;
        }),
      );
    }
  }

  public async deactivate(id: string): Promise<void> {
    await this.updateStatus(id, false);
  }

  public async delete(id: string): Promise<void> {
    await firstValueFrom(
      this.apollo.mutate<DeleteScoringFrameworkResponse, DeleteScoringFrameworkVars>({
        mutation: DELETE_SCORING_FRAMEWORK,
        variables: { id },
      }),
    );
    this._frameworks.update((list) => list.filter((f) => f.id !== id));
  }

  private async updateStatus(id: string, isActive: boolean): Promise<void> {
    const result = await firstValueFrom(
      this.apollo.mutate<UpdateScoringFrameworkResponse, UpdateScoringFrameworkVars>({
        mutation: UPDATE_SCORING_FRAMEWORK,
        variables: { id, input: { isActive } },
      }),
    );

    if (result.data?.updateScoringFramework) {
      const updated = this.mapFramework(result.data.updateScoringFramework);
      this._frameworks.update((list) => list.map((f) => (f.id === id ? updated : f)));
    }
  }

  private mapFramework(gql: GqlScoringFramework): ScoringFramework {
    const weights: Record<string, number> = {};
    for (const mc of gql.metricConfigurations ?? []) {
      weights[mc.metric.id] = mc.weight;
    }
    return {
      id: gql.id,
      name: gql.name,
      status: gql.isActive ? 'Active' : 'Deactivated',
      createdAt: gql.createdAt ? this.formatDate(new Date(gql.createdAt)) : '',
      createdBy: gql.createdBy?.fullName ?? '',
      weights,
    };
  }

  private formatDate(date: Date): string {
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }
}
