import { Injectable, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import type {
  BonusCalculationStatus,
  GetBonusCalculationStatusResponse,
  GetBonusCalculationStatusVars,
} from '@core/types/bonus-calculation-status.types';
import { SUCCESSFUL_CALCULATION } from '@core/data/bonus-calculation-status.data';
import { GET_BONUS_CALCULATION_STATUS } from '@graphql/queries/bonus-calculation-status.queries';

/** The status of the latest bonus calculation of the selected bonus period. */
@Injectable({ providedIn: 'root' })
export class BonusCalculationStatusService {
  private readonly _apollo = inject(Apollo);

  public readonly status = signal<BonusCalculationStatus>(SUCCESSFUL_CALCULATION);

  /**
   * Loads the status of a period. A period that is not selected, one that was never calculated,
   * or a status that cannot be loaded counts as successful, so a failing status never hides
   * scores or blocks the page.
   */
  public async load(bonusPeriodId: string | null): Promise<void> {
    if (!bonusPeriodId) {
      this.status.set(SUCCESSFUL_CALCULATION);
      return;
    }
    try {
      this.status.set(await this.fetchStatus(bonusPeriodId));
    } catch {
      this.status.set(SUCCESSFUL_CALCULATION);
    }
  }

  protected async fetchStatus(bonusPeriodId: string): Promise<BonusCalculationStatus> {
    const { data } = await firstValueFrom(
      this._apollo.query<GetBonusCalculationStatusResponse, GetBonusCalculationStatusVars>({
        query: GET_BONUS_CALCULATION_STATUS,
        variables: { bonusPeriodId },
        fetchPolicy: 'network-only',
      }),
    );
    const record = data?.bonusCalculationStatus;
    if (!record) return SUCCESSFUL_CALCULATION;
    return {
      status: record.status,
      noNewUpdate: record.noNewUpdate,
      lastAttemptAt: record.lastAttemptAt,
      errorMessage: record.errorMessage === '' ? null : record.errorMessage,
    };
  }
}
