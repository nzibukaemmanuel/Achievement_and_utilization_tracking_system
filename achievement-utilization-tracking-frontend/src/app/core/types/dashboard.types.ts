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

export type OverviewTableRow = {
  id: string;
  code: string;
  startDate: string;
  createdAt: string | null;
  status: string;
};

export type DashboardSummaryData = {
  totalProjects: number;
  totalPis: number;
};

export type DashboardPiSummary = {
  active: { id: string; code: string } | null;
  totalProjects: number;
  totalInactivePis: number;
  recentPis: DashboardPiRow[];
  allPiPeriods: DashboardPiItem[];
  topProjects: TopProject[];
};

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

/** The backend's WorkforceTrendResponse has no monthlyTotals field; the service derives it from rows. */
export type WorkforceTrendResponseData = Omit<WorkforceTrendData, 'monthlyTotals'>;

export type GetWorkforceTrendResponse = {
  workforceTrend: WorkforceTrendResponseData;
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
  /** The most one person on this row can earn: a rate, not a total. */
  maxAmount: number;
  /** What the whole row can earn (FTE x the rate); these add up to the Grand Total. */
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

/** The bonus expenditure report for one country, kept so the "All" view can show each country on its own. */
export type BonusCountryReport = {
  country: string;
  grandTotal: number;
  rows: BonusExpenditureReportRow[];
};

/** The Max Amount table for one country. Amounts are in that country's currency, so they are never added across countries. */
export type BonusCountryDetail = {
  country: string;
  /** Display name with the currency code, for example "Ghana (GHS)". */
  label: string;
  detail: BonusExpenditureDetail;
};

export type BonusExportFormat = 'excel' | 'pdf' | 'csv';

export interface BonusExportPayload {
  periodKind: 'PI' | 'BP';
  periodCode: string;
  period: string;
  country: string;
  headcountDetail: BonusExpenditureDetail;
  fteDetail: BonusExpenditureDetail;
  maxAmountDetail: BonusExpenditureDetail;
  /** Set only when all countries are selected: one Max Amount table per country instead of a sum. */
  maxAmountCountryDetails?: BonusCountryDetail[];
}

export interface SheetConfig {
  sheetName: string;
  sectionTitle: string;
  detail: BonusExpenditureDetail;
  formatter: (v: number) => string;
  /** Country shown on the sheet when it differs from the payload country. */
  country?: string;
}
