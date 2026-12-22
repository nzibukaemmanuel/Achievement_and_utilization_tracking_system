import type { GqlPage, PageInput } from '@core/types/gql-page.types';

export const SeniorityLevel = {
  JuniorAssociate: 'Junior Associate',
  Associate: 'Associate',
  SeniorAssociate: 'Senior Associate',
  Expert: 'Expert',
  Principal: 'Principal',
} as const;

export type SeniorityLevel = (typeof SeniorityLevel)[keyof typeof SeniorityLevel];

export const SENIORITY_CODE_TO_LEVEL: Record<string, SeniorityLevel> = {
  JA: SeniorityLevel.JuniorAssociate,
  AS: SeniorityLevel.Associate,
  SA: SeniorityLevel.SeniorAssociate,
  Ex: SeniorityLevel.Expert,
  EX: SeniorityLevel.Expert,
  PR: SeniorityLevel.Principal,
  // Full-name pass-through (API returns full names, not codes)
  'Junior Associate': SeniorityLevel.JuniorAssociate,
  Associate: SeniorityLevel.Associate,
  'Senior Associate': SeniorityLevel.SeniorAssociate,
  Expert: SeniorityLevel.Expert,
  Principal: SeniorityLevel.Principal,
};

export const SENIORITY_SORT_ORDER: Record<string, number> = {
  [SeniorityLevel.JuniorAssociate]: 0,
  [SeniorityLevel.Associate]: 1,
  [SeniorityLevel.SeniorAssociate]: 2,
  [SeniorityLevel.Expert]: 3,
  [SeniorityLevel.Principal]: 4,
};

export interface GqlSeniorityLevel {
  id: string;
  name: string;
  country: string | null;
  clientBillableAmt: number | null;
  clientNonBillableAmt: number | null;
  internalApprovedAmt: number | null;
  bonusEligible: boolean;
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

export interface UpdateSeniorityLevelBonusEligibilityResponse {
  updateSeniorityLevelBonusEligibility: GqlSeniorityLevel;
}

export interface UpdateSeniorityLevelBonusEligibilityVars {
  id: string;
  bonusEligible: boolean;
}

export interface UpdateSeniorityLevelBonusAmountsVars {
  id: string;
  clientBillableAmt?: number | null;
  clientNonBillableAmt?: number | null;
  internalApprovedAmt?: number | null;
}
