import { inject, Injectable, Signal, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import type { BonusConfigEntry, SeniorityLevelUpdate } from '@core/types/bonus-configuration.types';
import type {
  GqlSeniorityLevel,
  UpdateSeniorityLevelBonusAmountsVars,
  UpdateSeniorityLevelBonusEligibilityVars,
} from '@core/types/seniority-level.types';
import { GET_SENIORITY_LEVELS } from '@graphql/queries/seniority-level.queries';
import {
  UPDATE_SENIORITY_LEVEL_BONUS_AMOUNTS,
  UPDATE_SENIORITY_LEVEL_BONUS_ELIGIBILITY,
} from '@graphql/mutations/seniority-level.mutations';
import { SENIORITY_CODE_TO_LEVEL, SENIORITY_SORT_ORDER } from '@core/types/seniority-level.types';

@Injectable({ providedIn: 'root' })
export class SeniorityLevelService {
  public readonly entries: Signal<BonusConfigEntry[]>;
  public readonly loading: Signal<boolean>;

  private readonly _entries = signal<BonusConfigEntry[]>([]);
  private readonly _loading = signal(false);
  private readonly _hasLoaded = signal(false);
  private readonly _apollo = inject(Apollo);

  constructor() {
    this.entries = this._entries.asReadonly();
    this.loading = this._loading.asReadonly();
  }

  public async loadIfNeeded(): Promise<void> {
    if (this._hasLoaded()) return;
    await this.load();
  }

  public async load(): Promise<void> {
    this._loading.set(true);
    try {
      this._entries.set(await this.getAll());
    } finally {
      this._loading.set(false);
      this._hasLoaded.set(true);
    }
  }

  public async saveAll(changes: readonly SeniorityLevelUpdate[]): Promise<void> {
    const updated = await Promise.all(changes.map((c) => this.updateBonusAmounts(c)));
    this._entries.update((list) =>
      list.map((e) => {
        const u = updated.find((u) => u.id === e.id);
        return u ? { ...e, ...u } : e;
      }),
    );
  }

  /** Flips the toggle at once and puts the old value back if the backend rejects the change. */
  public async setBonusEligible(id: string, bonusEligible: boolean): Promise<void> {
    const previous = this._entries().find((e) => e.id === id)?.bonusEligible;
    this.patchEntry(id, { bonusEligible });
    try {
      const variables: UpdateSeniorityLevelBonusEligibilityVars = { id, bonusEligible };
      const { data } = await firstValueFrom(
        this._apollo.mutate({
          mutation: UPDATE_SENIORITY_LEVEL_BONUS_ELIGIBILITY,
          variables,
        }),
      );
      if (!data?.updateSeniorityLevelBonusEligibility) {
        throw new Error(`Failed to update bonus eligibility for seniority level ${id}.`);
      }
      this.patchEntry(id, this.mapEntry(data.updateSeniorityLevelBonusEligibility));
    } catch (error) {
      if (previous !== undefined) this.patchEntry(id, { bonusEligible: previous });
      throw error;
    }
  }

  private patchEntry(id: string, patch: Partial<BonusConfigEntry>): void {
    this._entries.update((list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }

  private async getAll(): Promise<BonusConfigEntry[]> {
    const { data } = await firstValueFrom(
      this._apollo.query({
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

  private async updateBonusAmounts(change: SeniorityLevelUpdate): Promise<BonusConfigEntry> {
    const variables: UpdateSeniorityLevelBonusAmountsVars = {
      id: change.id,
      clientBillableAmt: change.clientBillableAmt,
      clientNonBillableAmt: change.clientNonBillableAmt,
      internalApprovedAmt: change.internalApprovedAmt,
    };
    const { data } = await firstValueFrom(
      this._apollo.mutate({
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
    bonusEligible: gql.bonusEligible,
  });
}
