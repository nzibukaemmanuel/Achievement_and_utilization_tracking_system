export type AmountField = 'clientBillableAmt' | 'clientNonBillableAmt' | 'internalApprovedAmt';

export type FormRow = {
  clientBillableAmt: string;
  clientNonBillableAmt: string;
  internalApprovedAmt: string;
};

export type FieldErrors = Partial<Record<AmountField, string>>;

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
