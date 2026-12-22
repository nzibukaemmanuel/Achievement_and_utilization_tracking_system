import type { BonusCalculationStatus } from '@core/types/bonus-calculation-status.types';

/** The status shown when nothing says otherwise: results are current. */
export const SUCCESSFUL_CALCULATION: BonusCalculationStatus = {
  status: 'SUCCESS',
  noNewUpdate: false,
  lastAttemptAt: null,
  errorMessage: null,
};

/**
 * True when the latest attempt did not give current results: it did not succeed, or it succeeded
 * but Clock-IT had no new update.
 */
export function isCalculationOutdated(status: BonusCalculationStatus | null): boolean {
  return status !== null && (status.status !== 'SUCCESS' || status.noNewUpdate);
}

function whatHappened(status: BonusCalculationStatus): string {
  if (status.status === 'RUNNING') return 'is still running';
  return status.status === 'SUCCESS'
    ? 'completed, but Clock-IT had no new update'
    : 'did not complete';
}

/**
 * The banner text. A failed or empty calculation keeps the earlier scores, so the text says the
 * scores shown may be outdated, and gives the reason when the backend recorded one.
 */
export function outdatedBannerMessage(status: BonusCalculationStatus): string {
  const reason = status.status === 'FAILED' && status.errorMessage ? ` ${status.errorMessage}` : '';
  return `The latest bonus calculation ${whatHappened(status)}, so the scores shown may be outdated.${reason}`;
}

/** The warning a payroll download carries when its results may be outdated. */
export function outdatedExportWarning(status: BonusCalculationStatus): string {
  return `Warning: these results may be outdated. The latest bonus calculation ${whatHappened(status)}.`;
}
