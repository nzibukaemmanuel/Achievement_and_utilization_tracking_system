export type GqlPiStatus = 'UPCOMING' | 'ACTIVE' | 'COMPLETED' | 'FINALIZED';

export interface GqlPageMeta {
  currentPage: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
}

export interface GqlPiPeriod {
  id: string;
  code: string;
  startDate: string;
  endDate: string | null;
  status: GqlPiStatus;
}

export interface GqlPiPeriodPage {
  content: GqlPiPeriod[];
  meta: GqlPageMeta;
}

export interface ListPiPeriodsResponse {
  piPeriods: GqlPiPeriodPage;
}

export interface CreatePiPeriodResponse {
  createNewPiPeriod: GqlPiPeriod;
}

export interface UpdatePiPeriodResponse {
  updatePiPeriod: GqlPiPeriod;
}

export interface DeletePiPeriodResponse {
  deletePiPeriod: { message: string };
}

export interface ListPiPeriodsVars {
  input: {
    name?: string | null;
    status?: string | null;
    page: { page: number; pageSize: number };
  };
}

export interface CreatePiPeriodVars {
  input: { startDate: string; endDate: string; frameworkId: number };
}

export interface UpdatePiPeriodVars {
  id: number;
  input: { status?: GqlPiStatus; startDate?: string; endDate?: string; frameworkId?: number };
}

export interface DeletePiPeriodVars {
  id: number;
}
