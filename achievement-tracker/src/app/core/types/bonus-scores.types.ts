import { GqlPage, PageInput } from './gql-page.types';

// ── piEarnedBonuses ──────────────────────────────────────────────────────────

export type PiEarnedBonus = {
  id: string;
  employee: { id: string; fullName: string; email: string };
  score: number;
  amount: number;
  createdAt: string;
  updatedAt: string;
};

export type PiEarnedBonusLoadParams = {
  piPeriodId?: string | null;
  page?: number;
};

export type GetPiEarnedBonusesVars = {
  input: {
    piPeriodId?: string | null;
    page: PageInput;
  };
};

export type GetPiEarnedBonusesResponse = {
  piEarnedBonuses: GqlPage<PiEarnedBonus>;
};

// ── individualMonthlyScores (bonus-scores variant) ───────────────────────────
// Lean types that match what the API actually returns for primary vs extras.

export type BonusMonthlyEntry = {
  id: string;
  project: { id: string; name: string };
  periodMonth: number;
  periodYear: number;
  weightedAmount: number;
};

export type BonusMonthlyPrimary = BonusMonthlyEntry & {
  employee: { id: string; fullName: string; email: string };
  seniorityLevel: string;
  capacityPercent: number;
  score: number;
  maxBonus: number | null;
  numberOfDays: number;
  computedAt: string;
};

export type BonusMonthlyGroup = {
  employeeId: string;
  primary: BonusMonthlyPrimary;
  extras: BonusMonthlyEntry[];
};

export type GetBonusMonthlyScoresVars = {
  input: {
    piPeriodId?: string | null;
    page: PageInput;
  };
};

export type GetBonusMonthlyScoresResponse = {
  individualMonthlyScores: GqlPage<BonusMonthlyGroup>;
};

// ── Joined table row ─────────────────────────────────────────────────────────

export type BonusScoreRow = {
  id: string;
  employee: { id: string; fullName: string; email: string };
  score: number;
  amount: number;
  projectName: string;
  projectId: string;
  seniorityLevel: string;
};
