import type { GqlPage, PageInput } from './gql-page.types';

export type EarnedBonusItem = {
  id: string;
  employee: { id: string; fullName: string; country: string };
  score: number;
  amount: number;
  maxBonus: number;
};

export type EarnedBonusLoadParams = {
  bonusPeriodId?: string | null;
  search?: string | null;
  page?: number;
  pageSize?: number;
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
    periodMonth?: number | null;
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

export type BonusScoresExportFormat = 'excel' | 'pdf';

/** One bonus score as it appears in an export, already resolved to display text. */
export type BonusScoreExportRow = {
  employeeName: string;
  project: string;
  position: string;
  country: string;
  /** Formatted as shown on the page, e.g. "85.00%". */
  bonusScore: string;
};

/** A calculation warning (a row the bonus calculation skipped) as it appears in an export. */
export type BonusScoreExportWarning = {
  employeeName: string;
  project: string;
  /** What happened to the row, with its detail in brackets when it has one. */
  reason: string;
  /** What to do about it. */
  action: string;
  /** "MM/YYYY" or "MM/YYYY - MM/YYYY". Empty when the whole project was skipped. */
  dates: string;
};

/** Everything an export file needs, so the file builders do no data work of their own. */
export type BonusScoresExportPayload = {
  /** Bonus period code, e.g. "BP1". Used to name the file. */
  periodCode: string;
  /** Bonus period code and range as the page shows it, e.g. "BP1 (Jan–Mar)". */
  periodLabel: string;
  /** Names the applied filters so the file says what it covers. Empty when nothing is filtered. */
  appliedFilters: string[];
  rows: BonusScoreExportRow[];
  warnings: BonusScoreExportWarning[];
  generatedAt: string;
};
