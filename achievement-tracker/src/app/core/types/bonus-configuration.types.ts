export type AmountField = 'clientBillableAmt' | 'clientNonBillableAmt' | 'internalApprovedAmt';

export interface BonusConfigEntry {
  id: string;
  name: string;
  clientBillableAmt: number | null;
  clientNonBillableAmt: number | null;
  internalApprovedAmt: number | null;
}

export interface SeniorityLevelUpdate {
  id: string;
  clientBillableAmt: number | null;
  clientNonBillableAmt: number | null;
  internalApprovedAmt: number | null;
}
