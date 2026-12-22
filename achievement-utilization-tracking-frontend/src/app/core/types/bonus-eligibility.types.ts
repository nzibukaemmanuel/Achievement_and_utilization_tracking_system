/** Which bonus amount a score row was calculated with, saved by the backend at calculation time. */
export type BonusEligibility =
  | 'CLIENT_BILLABLE'
  | 'CLIENT_NON_BILLABLE'
  | 'INTERNAL_BILLABLE'
  | 'INTERNAL_NON_BILLABLE';
