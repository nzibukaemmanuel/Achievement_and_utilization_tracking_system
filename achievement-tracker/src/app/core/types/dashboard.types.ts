import type { GqlPage, PageInput } from './gql-page.types';

export type BarTooltipState = {
  visible: boolean;
  name: string;
  value: number;
  top: number;
  left: number;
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

export type DashboardPiRow = Omit<DashboardPiItem, 'endDate'>;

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
  id: string;
  name: string;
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

export type WorkforceTrendFilterInput = {
  piPeriodId: string;
  periodMonth?: number | null;
  periodYear?: number | null;
  country?: string | null;
  category?: string | null;
  seniorityLevel?: string | null;
  headcountMin?: number | null;
  headcountMax?: number | null;
};

export type AllocationMonthTotal = {
  periodMonth: number;
  periodYear: number;
  total: number;
};

export type WorkforceTrendRow = {
  periodMonth: number;
  periodYear: number;
  projectCategory: string;
  seniorityLevel: string;
  headcount: number;
  totalCapacity: number;
};

export type WorkforceTrendData = {
  piPeriodId: string;
  piTotalHeadcount: number;
  avgPerMonth: number;
  largestGroup: string;
  monthlyTotals: AllocationMonthTotal[];
  rows: WorkforceTrendRow[];
};

export type GetWorkforceTrendResponse = {
  workforceTrend: WorkforceTrendData;
};

export type GetWorkforceTrendVars = {
  filter: WorkforceTrendFilterInput;
};

export type AllocationDetailRow = {
  key: string;
  label: string;
  badgeClasses: string;
  counts: number[];
  piTotal: number;
};

export type AllocationDetail = {
  monthHeaders: string[];
  rows: AllocationDetailRow[];
  monthlyTotals: number[];
  grandTotal: number;
};

export type AllocationTableItem = AllocationDetailRow & { readonly id: string };
