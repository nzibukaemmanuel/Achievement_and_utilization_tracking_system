import type { GqlPage, PageInput } from './gql-page.types';

export type PiEarnedBonusItem = {
  id: string;
  employee: { id: string; fullName: string };
  score: number;
  amount: number;
};

export type PiEarnedBonusLoadParams = {
  piPeriodId?: string | null;
  search?: string | null;
  page?: number;
};

export type GetPiEarnedBonusesVars = {
  input: {
    piPeriodId?: string | null;
    search?: string | null;
    page: PageInput;
  };
};

export type GetPiEarnedBonusesResponse = {
  piEarnedBonuses: GqlPage<PiEarnedBonusItem>;
};
