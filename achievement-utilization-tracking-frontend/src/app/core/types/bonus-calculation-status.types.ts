export type BonusCalculationRunStatus = 'SUCCESS' | 'FAILED' | 'RUNNING';

/**
 * How the latest bonus calculation of a bonus period ended. When it did not give current results,
 * the scores on screen are still the ones from the last successful calculation.
 */
export type BonusCalculationStatus = {
  status: BonusCalculationRunStatus;
  /** True when the latest attempt finished but Clock-IT had no new update. */
  noNewUpdate: boolean;
  lastAttemptAt: string | null;
  errorMessage: string | null;
};

/** The status as the API returns it. */
export type BonusCalculationStatusRecord = BonusCalculationStatus & { bonusPeriodId: string };

export type GetBonusCalculationStatusVars = { bonusPeriodId: string };

/** The status is null for a bonus period that has never been calculated. */
export type GetBonusCalculationStatusResponse = {
  bonusCalculationStatus: BonusCalculationStatusRecord | null;
};
