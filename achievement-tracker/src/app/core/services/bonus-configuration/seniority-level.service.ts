import { inject, Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import type { BonusConfigEntry, SeniorityLevelUpdate } from '@core/types/bonus-configuration.types';
import type {
  GqlSeniorityLevel,
  UpdateSeniorityLevelBonusAmountsVars,
} from '@core/types/seniority-level.types';
import { GET_SENIORITY_LEVELS } from '@graphql/queries/seniority-level.queries';
import { UPDATE_SENIORITY_LEVEL_BONUS_AMOUNTS } from '@graphql/mutations/seniority-level.mutations';
import { SENIORITY_CODE_TO_LEVEL, SENIORITY_SORT_ORDER } from '@core/types/seniority-level.types';

@Injectable({ providedIn: 'root' })
export class SeniorityLevelService {
  private readonly apollo = inject(Apollo);

  public async getAll(): Promise<BonusConfigEntry[]> {
    const { data } = await firstValueFrom(
      this.apollo.query({
        query: GET_SENIORITY_LEVELS,
        variables: {
          input: {
            page: { page: 0, pageSize: 100, sortBy: 'name', sortDirection: 'ASC' },
          },
        },
        fetchPolicy: 'network-only',
      }),
    );
    return (data?.seniorityLevels.content ?? [])
      .map(this.mapEntry)
      .sort((a, b) => (SENIORITY_SORT_ORDER[a.name] ?? 99) - (SENIORITY_SORT_ORDER[b.name] ?? 99));
  }

  public async updateBonusAmounts(change: SeniorityLevelUpdate): Promise<BonusConfigEntry> {
    const variables: UpdateSeniorityLevelBonusAmountsVars = {
      id: change.id,
      clientBillableAmt: change.clientBillableAmt,
      clientNonBillableAmt: change.clientNonBillableAmt,
      internalApprovedAmt: change.internalApprovedAmt,
    };
    const { data } = await firstValueFrom(
      this.apollo.mutate({
        mutation: UPDATE_SENIORITY_LEVEL_BONUS_AMOUNTS,
        variables,
      }),
    );
    if (!data?.updateSeniorityLevelBonusAmounts) {
      throw new Error(`Failed to update seniority level ${change.id}.`);
    }
    return this.mapEntry(data.updateSeniorityLevelBonusAmounts);
  }

  private readonly mapEntry = (gql: GqlSeniorityLevel): BonusConfigEntry => ({
    id: gql.id,
    name: SENIORITY_CODE_TO_LEVEL[gql.name] ?? gql.name,
    country: gql.country,
    clientBillableAmt: gql.clientBillableAmt,
    clientNonBillableAmt: gql.clientNonBillableAmt,
    internalApprovedAmt: gql.internalApprovedAmt,
  });
}
