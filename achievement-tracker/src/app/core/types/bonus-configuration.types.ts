import { AmountField } from '@core/enums/amount-field.enum';

export type FormRow = {
  clientBillableAmt: string;
  clientNonBillableAmt: string;
  internalApprovedAmt: string;
};

export type FieldErrors = Partial<Record<AmountField, string>>;

export interface BonusConfigEntry {
  id: string;
  name: string;
  country: string | null;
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
