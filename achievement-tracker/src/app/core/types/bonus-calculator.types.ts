import { GqlPage, PageInput } from './gql-page.types';

export type IndividualMonthlyScoreItem = {
  id: string;
  employee: { id: string; fullName: string };
  project: { id: string; name: string };
  pta: { id: string; taScore: number };
  periodMonth: number;
  periodYear: number;
  capacityPercent: number;
  seniorityLevel: string;
  score: number;
  maxBonus: number | null;
  weightedAmount: number;
  numberOfDays: number;
  computedAt: string;
  createdAt: string | null;
  updatedAt: string | null;
};

export type IndividualMonthlyScoreLoadParams = {
  piPeriodId?: string | null;
  employeeId?: string | null;
  employeeName?: string | null;
  projectId?: string | null;
  seniorityLevel?: string | null;
  periodMonth?: number | null;
  periodYear?: number | null;
  minCapacityPercent?: number | null;
  maxCapacityPercent?: number | null;
  minScore?: number | null;
  maxScore?: number | null;
  page?: number;
};

export type GetIndividualMonthlyScoresVars = {
  input: {
    piPeriodId?: string | null;
    employeeId?: string | null;
    employeeName?: string | null;
    projectId?: string | null;
    seniorityLevel?: string | null;
    periodMonth?: number | null;
    periodYear?: number | null;
    minCapacityPercent?: number | null;
    maxCapacityPercent?: number | null;
    minScore?: number | null;
    maxScore?: number | null;
    page: PageInput;
  };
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
  piPeriodId: string;
};

export type ComputeIndividualMonthlyScoresResponse = {
  computeIndividualMonthlyScores: IndividualMonthlyScoreItem[];
};
