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
  bonusEligible: boolean;
}

export type SeniorityLevelUpdate = Omit<BonusConfigEntry, 'name' | 'country' | 'bonusEligible'>;
