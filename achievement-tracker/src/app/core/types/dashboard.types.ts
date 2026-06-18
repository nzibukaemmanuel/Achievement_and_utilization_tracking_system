import type { GqlPage, PageInput } from './gql-page.types';

export type BarTooltipState = {
  visible: boolean;
  name: string;
  value: number;
  top: number;
  left: number;
};

export type DashboardPiRow = {
  id: string;
  code: string;
  startDate: string;
  createdAt: string;
  status: string;
};

export type TopProject = {
  name: string;
  score: number;
};

export type ProjectTypeSlice = {
  label: string;
  count: number;
  percentage: number;
};

export type DashboardPiItem = {
  id: string;
  code: string;
  startDate: string;
  endDate: string | null;
  status: string;
  createdAt: string;
};

export type DashboardProjectItem = {
  id: string;
  name: string;
  type: string;
  bonusEligibility: string | null;
};

export type DashboardSummaryData = {
  activePiCode: string | null;
  totalProjects: number;
  totalScoringFrameworks: number;
  totalPis: number;
};

export type TopPerformingProjectItem = {
  projectId: string;
  projectName: string;
  taScore: number;
};

export type GetDashboardSummaryResponse = {
  dashboardSummary: DashboardSummaryData;
};

export type GetDashboardPiListResponse = {
  piPeriods: GqlPage<DashboardPiItem>;
};

export type GetDashboardPiListVars = {
  input: {
    name?: string | null;
    status?: string | null;
    page: PageInput;
  };
};

export type GetDashboardProjectsResponse = {
  projects: GqlPage<DashboardProjectItem>;
};

export type GetDashboardProjectsVars = {
  input: {
    page: PageInput;
    type?: string;
    status?: string;
  };
};

export type GetTopPerformingProjectsResponse = {
  topPerformingProjects: TopPerformingProjectItem[];
};

export type GetTopPerformingProjectsVars = {
  piPeriodId?: string | null;
};
