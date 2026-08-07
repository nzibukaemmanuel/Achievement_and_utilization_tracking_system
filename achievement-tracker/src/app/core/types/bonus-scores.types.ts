import type { GqlPage, PageInput } from './gql-page.types';

export type EarnedBonusItem = {
  id: string;
  employee: { id: string; fullName: string; country: string };
  score: number;
  amount: number;
  maxBonus: number;
  maxPercentOfSalary: number | null;
};

export type EarnedBonusLoadParams = {
  bonusPeriodId?: string | null;
  search?: string | null;
  page?: number;
};

export type GetEarnedBonusesVars = {
  input: {
    bonusPeriodId?: string | null;
    search?: string | null;
    page: PageInput;
  };
};

export type GetEarnedBonusesResponse = {
  piEarnedBonuses: GqlPage<EarnedBonusItem>;
};

export type EmployeeMaxPercentEntry = {
  employeeId: string;
  maxPercentOfSalary: number;
};

export type SetEmployeeMaxPercentVars = {
  input: {
    bonusPeriodId: string;
    entries: EmployeeMaxPercentEntry[];
  };
};

export type SetEmployeeMaxPercentResponse = {
  setEmployeeMaxPercentOfSalary: EarnedBonusItem[];
};

/** One employee's backend-aggregated bonus for a single month — the source of truth for the monthly breakdown modal. */
export type MonthlyEarnedBonusItem = {
  id: string;
  employee: { id: string; fullName: string; country: string };
  periodMonth: number;
  periodYear: number;
  score: number;
  amount: number;
  maxBonus: number;
  seniorityLevel: string;
};

export type GetMonthlyEarnedBonusesVars = {
  input: {
    bonusPeriodId?: string | null;
    employeeId?: string | null;
    page: PageInput;
  };
};

export type MonthlyEarnedBonusGroup = {
  employeeId: string;
  primary: MonthlyEarnedBonusItem;
  extras: MonthlyEarnedBonusItem[];
};

export type GetMonthlyEarnedBonusesResponse = {
  monthlyEarnedBonuses: GqlPage<MonthlyEarnedBonusGroup>;
};

export type OverrideBonusCapEntry = { mebId: string; newMaxBonus: number };

export type OverrideBonusCapVars = {
  input: { bonusPeriodId: string; entries: OverrideBonusCapEntry[] };
};

export type OverrideBonusCapResponse = {
  overrideBonusCap: MonthlyEarnedBonusItem[];
};
