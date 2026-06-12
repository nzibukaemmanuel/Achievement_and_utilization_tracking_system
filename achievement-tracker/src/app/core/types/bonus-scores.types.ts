import { GqlPage, PageInput } from './gql-page.types';

// ── piEarnedBonuses ──────────────────────────────────────────────────────────

export type PiEarnedBonus = {
  id: string;
  employee: {
    id: string;
    fullName: string;
    seniorityLevel: {
      name: string;
      clientBillableAmt: number;
    };
  };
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

// ── monthlyEarnedBonuses (modal) ─────────────────────────────────────────────

export type MonthlyEarnedBonus = {
  id: string;
  periodMonth: number;
  periodYear: number;
  score: number;
  amount: number;
  maxBonus: number;
  seniorityLevel: string;
  createdAt: string;
  updatedAt: string;
};

export type GetMonthlyEarnedBonusesVars = {
  input: {
    piPeriodId?: string | null;
    employeeId?: string | null;
    page: PageInput;
  };
};

export type GetMonthlyEarnedBonusesResponse = {
  monthlyEarnedBonuses: GqlPage<MonthlyEarnedBonus>;
};

// ── Joined table row ─────────────────────────────────────────────────────────

export type BonusScoreRow = {
  id: string;
  employee: { id: string; fullName: string };
  score: number;
  amount: number;
  seniorityLevel: string;
  maxBonusPerPosition: number;
};
