import { GqlPage, PageInput } from './gql-page.types';

export type Metric = { id: string; name: string; weight: number };
export type ProjectScoreMetric = { id: string; name: string };

export type PiStatus = 'UPCOMING' | 'ACTIVE' | 'COMPLETED' | 'FINALIZED';
export type ProjectScoresInput = {
  stakeholderSatisfaction: number;
  operationalStability: number;
  securityRating: number;
  sonarQube: number;
  aiUsage: number;
};

export type PiLoadParams = {
  name?: string;
  status?: string;
  page?: number;
};
export type Pi = {
  id: string;
  code: string;
  startDate: string;
  endDate: string | null;
  status: PiStatus;
};

export type CreatePiInput = {
  startDate: Date | null;
  endDate: Date | null;
  scoringFrameworkId: string;
};

export type GqlPiPeriod = {
  id: string;
  code: string;
  startDate: string;
  endDate: string | null;
  status: PiStatus;
};

export type ListPiPeriodsResponse = {
  piPeriods: GqlPage<GqlPiPeriod>;
};

export type CreatePiPeriodResponse = {
  createNewPiPeriod: GqlPiPeriod;
};

export type UpdatePiPeriodResponse = {
  updatePiPeriod: GqlPiPeriod;
};

export type DeletePiPeriodResponse = {
  deletePiPeriod: { message: string };
};

export type ListPiPeriodsVars = {
  input: {
    name?: string | null;
    status?: string | null;
    page: PageInput;
  };
};

export type CreatePiPeriodVars = {
  input: { startDate: string; endDate: string; frameworkId: number };
};

export type UpdatePiPeriodVars = {
  id: number;
  input: { status?: PiStatus; startDate?: string; endDate?: string; frameworkId?: number };
};

export type DeletePiPeriodVars = {
  id: number;
};
