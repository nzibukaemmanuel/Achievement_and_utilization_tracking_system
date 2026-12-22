import { BonusEligibility } from './bonus-eligibility.types';
import { GqlPage, PageInput } from './gql-page.types';

export type ViewMode = 'staffing' | 'finance';

export type CapEditState = {
  readonly capEdits: Record<string, string>;
  readonly capEditErrors: Record<string, string>;
  readonly onCapEdit: (mebId: string, value: string) => void;
};

export type IndividualMonthlyScoreItem = {
  id: string;
  employee: { id: string; fullName: string; country: string };
  project: { id: string; name: string };
  pta: { id: string; taScore: number };
  periodMonth: number;
  periodYear: number;
  capacityPercent: number;
  seniorityLevel: string;
  bonusEligibility?: BonusEligibility | null;
  score: number;
  maxBonus: number | null;
  weightedAmount: number;
  numberOfDays: number;
  computedAt: string;
  createdAt: string | null;
  updatedAt: string | null;
};

type IndividualMonthlyScoreFilters = {
  bonusPeriodId?: string | null;
  employeeId?: string | null;
  search?: string | null;
  projectId?: string | null;
  seniorityLevel?: string | null;
  periodMonth?: number | null;
  periodYear?: number | null;
  minCapacityPercent?: number | null;
  maxCapacityPercent?: number | null;
  minScore?: number | null;
  maxScore?: number | null;
};

export type IndividualMonthlyScoreLoadParams = IndividualMonthlyScoreFilters & {
  page?: number;
  pageSize?: number;
};

export type GetIndividualMonthlyScoresVars = {
  input: IndividualMonthlyScoreFilters & { page: PageInput };
};

export type GetIndividualMonthlyScoresResponse = {
  individualMonthlyScores: GqlPage<EmployeeScoreGroup>;
};

export type EmployeeScoreGroup = {
  employeeId: string;
  primary: IndividualMonthlyScoreItem;
  extras: IndividualMonthlyScoreItem[];
};

export type ComputeIndividualMonthlyScoresVars = {
  bonusPeriodId: string;
};

export type ComputeIndividualMonthlyScoresResponse = {
  computeIndividualMonthlyScores: IndividualMonthlyScoreItem[];
};

export type BonusSkipReason =
  | 'NO_TARGET_ACHIEVEMENT'
  | 'NO_CLOCKIT_HOURS'
  | 'NO_SENIORITY_LEVEL'
  | 'POSITION_NOT_ELIGIBLE'
  | 'BILLABILITY_NOT_SET'
  | 'BILLABILITY_UNKNOWN'
  | 'LEVEL_AMOUNT_MISSING'
  | 'CAPACITY_OVER_100';

export type BonusComputeSkip = {
  id: string;
  employee: { id: string; fullName: string };
  project: { id: string; name: string };
  /** Null when the whole project was skipped (NO_TARGET_ACHIEVEMENT). */
  periodMonth: number | null;
  periodYear: number | null;
  reason: BonusSkipReason;
  /** Position name, billability value received, level name, or total capacity (e.g. "160%"), depending on the reason. */
  detail: string | null;
};

export type GetBonusComputeSkipsVars = {
  bonusPeriodId: string;
  page: { page: number; pageSize: number };
};

export type GetBonusComputeSkipsResponse = {
  bonusComputeSkips: GqlPage<BonusComputeSkip>;
};
