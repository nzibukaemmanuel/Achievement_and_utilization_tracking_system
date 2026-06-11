import type { GqlPage, PageInput } from '@core/types/gql-page.types';

export interface GqlSeniorityLevel {
  id: string;
  name: string;
  clientBillableAmt: number | null;
  clientNonBillableAmt: number | null;
  internalApprovedAmt: number | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface SeniorityLevelPageInput {
  search?: string;
  names?: string[];
  page: PageInput;
}

export interface GetSeniorityLevelsResponse {
  seniorityLevels: GqlPage<GqlSeniorityLevel>;
}

export interface GetSeniorityLevelsVars {
  input: SeniorityLevelPageInput;
}

export interface UpdateSeniorityLevelBonusAmountsResponse {
  updateSeniorityLevelBonusAmounts: GqlSeniorityLevel;
}

export interface UpdateSeniorityLevelBonusAmountsVars {
  id: string;
  clientBillableAmt?: number | null;
  clientNonBillableAmt?: number | null;
  internalApprovedAmt?: number | null;
}
