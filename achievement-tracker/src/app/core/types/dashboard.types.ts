import type { GqlPage, PageInput } from './gql-page.types';
import type { SeniorityLevel } from './seniority-level.types';
import type { BonusPeriodListItem } from './bonus-period.types';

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

/** Shared shape for the overview's PI / Bonus Period recent-periods table, rendered by a single auts-table. */
export type OverviewTableRow = {
  id: string;
  code: string;
  startDate: string;
  createdAt: string | null;
  status: string;
};

export type DashboardSummaryData = {
  activePiCode: string | null;
  totalProjects: number;
  totalPis: number;
};

/** All PI-domain dashboard state, grouped since these fields are always read/set together. */
export type DashboardPiSummary = {
  active: { id: string; code: string } | null;
  totalProjects: number;
  totalInactivePis: number;
  recentPis: DashboardPiRow[];
  allPiPeriods: DashboardPiItem[];
  topProjects: TopProject[];
};

/** All Bonus-Period-domain dashboard state, grouped since these fields are always read/set together. */
export type DashboardBonusPeriodSummary = {
  active: { id: string; code: string } | null;
  allBonusPeriods: BonusPeriodListItem[];
  projectTypeSlices: ProjectTypeSlice[];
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

export type BonusTableRow = {
  id: string;
  level: SeniorityLevel;
  counts: number[];
  piTotal: number;
};

export type BonusExpenditureGroup = {
  category: string;
  categoryLabel: string;
  rows: BonusTableRow[];
  subtotalCounts: number[];
  subtotalPiTotal: number;
};

export type BonusExpenditureDetail = {
  monthHeaders: string[];
  groups: BonusExpenditureGroup[];
  grandTotalCounts: number[];
  grandTotalPiTotal: number;
};

export type BonusExpenditureReportRow = {
  periodMonth: number;
  periodYear: number;
  projectCategory: string;
  seniorityLevel: string;
  headcount: number;
  totalCapacity: number;
  maxAmount: number;
  bonusAmount: number;
};

export type BonusExpenditureReportData = {
  piPeriodId: string;
  country: string | null;
  rows: BonusExpenditureReportRow[];
  grandTotal: number;
  bonusFteTotal: number;
};

export type GetBonusExpenditureReportResponse = {
  bonusExpenditureReport: BonusExpenditureReportData;
};

export type GetBonusExpenditureReportVars = {
  filter: {
    piPeriodId: string;
    country?: string | null;
  };
};

export type PiCompositionSlice = {
  projectCategory: string;
  headcount: number;
  percentage: number;
};

export type PiCompositionData = {
  piPeriodId: string;
  slices: PiCompositionSlice[];
};

export type GetPiCompositionResponse = {
  piComposition: PiCompositionData;
};

export type GetPiCompositionVars = {
  piPeriodId?: string | null;
  country?: string | null;
};

export type BonusExportFormat = 'excel' | 'pdf' | 'csv';

export interface BonusExportPayload {
  /** Whether periodCode/period refer to a PI or a Bonus Period — drives the "PI Period"/"Bonus Period" label and "PI TOTAL"/"BP TOTAL" column header in the exported file. */
  periodKind: 'PI' | 'BP';
  periodCode: string;
  period: string;
  country: string;
  headcountDetail: BonusExpenditureDetail;
  fteDetail: BonusExpenditureDetail;
  maxAmountDetail: BonusExpenditureDetail;
}

export interface SheetConfig {
  sheetName: string;
  sectionTitle: string;
  detail: BonusExpenditureDetail;
  formatter: (v: number) => string;
}
