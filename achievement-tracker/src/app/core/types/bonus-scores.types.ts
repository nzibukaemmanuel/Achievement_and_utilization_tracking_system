import type { GqlPage, PageInput } from './gql-page.types';

export type EarnedBonusItem = {
  id: string;
  employee: { id: string; fullName: string };
  score: number;
  amount: number;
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
