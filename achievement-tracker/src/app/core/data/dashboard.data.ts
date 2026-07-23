import type { Chart, ChartOptions, TooltipModel } from 'chart.js';
import type { Context as DataLabelsContext } from 'chartjs-plugin-datalabels';
import { cssVar } from '@helpers/css-var.utils';
import {
  ADMIN_AND_DELIVERY_COACH,
  ADMIN_DC_AND_STAFFING,
  MANAGEMENT_ONLY,
} from '@helpers/permissions';
import type {
  AllocationDetail,
  BarTooltipState,
  BonusExpenditureDetail,
  OverviewTableRow,
} from '@core/types/dashboard.types';
import type { TableColumn, TableStatusConfig } from '@core/types/table.types';
import { SeniorityLevel } from '@core/types/seniority-level.types';
import { PI_STATUS_LABELS } from '@core/data/pi.data';
import { BONUS_PERIOD_STATUS_LABELS } from '@core/data/bonus-period.data';
import { formatStartDate } from '@helpers/date.utils';
import type { FilterOption } from '@core/types/filter-option.types';
import type { BonusViewMode, OverviewTableMode } from '@core/types/store.types';
import type { IconName } from '@shared/ui-kit/icon/icon.component';
import { UserRole } from '@core/enums/user-role.enum';
import type { PageInput } from '@core/types/gql-page.types';

export const RECENT_PI_PAGE_SIZE = 5;
export const ALL_PERIODS_PAGE_SIZE = 100;
export const JUST_ENDED_BONUS_PERIOD_PAGE_SIZE = 1;

export const RECENT_PI_PAGE: PageInput = {
  page: 0,
  pageSize: RECENT_PI_PAGE_SIZE,
  sortBy: 'startDate',
  sortDirection: 'DESC',
};

export const ALL_PERIODS_PAGE: PageInput = {
  page: 0,
  pageSize: ALL_PERIODS_PAGE_SIZE,
  sortBy: 'startDate',
  sortDirection: 'DESC',
};

// Mirrors how "just ended PI" resolves — the most recently FINALIZED Bonus
// Period, not whichever one happens to be ACTIVE (which is often none, since
// that status is only ever set via an explicit manual activation action).
export const JUST_ENDED_BONUS_PERIOD_PAGE: PageInput = {
  page: 0,
  pageSize: JUST_ENDED_BONUS_PERIOD_PAGE_SIZE,
  sortBy: 'endDate',
  sortDirection: 'DESC',
};

export type { AllocationDetail, AllocationDetailRow } from '@core/types/dashboard.types';

export const INITIAL_BAR_TOOLTIP_STATE: BarTooltipState = {
  visible: false,
  name: '',
  value: 0,
  top: 0,
  left: 0,
};

export function getBarColorsDark(): readonly string[] {
  return ['#fdfdfd', '#a6a6a4', '#ff9054', '#656461', '#8c3200', '#a6a6a4', '#7DBFF8', '#336087'];
}

export function getBarColorsLight(): readonly string[] {
  return ['#08283b', '#5a6f7c', '#ff9054', '#b2bcc2', '#8c3200', '#a6a6a4', '#7DBFF8', '#336087'];
}

export function getPieColors(): readonly string[] {
  return ['#08283b', '#7e3af2', '#16bdca'];
}

function formatChartLabel(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value.join(' ');
  }

  return '';
}

// ── Dashboard query paging/limits ─────────────────────────────────────────
// Shared across dashboard.service.ts and dashboard.store.ts so both stay in
// sync — e.g. the recent-items limit backs both the backend page size for
// recent PIs and the frontend slice for recent Bonus Periods.
export const DASHBOARD_FIRST_PAGE = 0;
export const RECENT_PERIODS_LIMIT = 5;
export const SINGLE_ITEM_PAGE_SIZE = 1;
export const ALL_ITEMS_PAGE_SIZE = 100;
export const TOP_PROJECTS_LIMIT = 6;
export const TOP_PROJECTS_LIMIT_DELIVERY_COACH = 8;

// Delivery Coach sees a deeper Top Projects bar chart than other roles.
export function getTopProjectsLimit(role: string | null): number {
  return role === UserRole.DeliveryCoach ? TOP_PROJECTS_LIMIT_DELIVERY_COACH : TOP_PROJECTS_LIMIT;
}

// Shared by every chart options builder below.
export const CHART_ANIMATION_DURATION_MS = 400;

export const BONUS_ELIGIBILITY_LABELS: Record<string, string> = {
  CLIENT: 'Client Billable',
  CLIENT_NON_BILLABLE: 'Client Non-Billable',
  INTERNAL_APPROVED: 'Internal Approved',
};

export const PIE_CHART_LABEL_ORDER: readonly string[] = [
  'Client Non-Billable',
  'Internal Approved',
  'Client Billable',
];

export const PIE_OPTIONS: ChartOptions<'pie'> = {
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: CHART_ANIMATION_DURATION_MS },
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx) => ` ${ctx.parsed}%`,
      },
    },
    datalabels: {
      color: () => cssVar('--color-brandDarkBlue'),
      anchor: 'center',
      align: 'center',
      font: { family: 'Inter, sans-serif', size: 11, weight: 600 },
      formatter: (value: number, ctx: DataLabelsContext) => {
        const raw = ctx.chart.data.labels?.[ctx.dataIndex];
        const label = typeof raw === 'string' ? raw : '';
        return [...label.split(' '), `${value}%`];
      },
      display: (ctx: DataLabelsContext): boolean => {
        const vals = ctx.dataset.data as number[];
        const total = vals.reduce((a, b) => a + b, 0);
        if (vals[ctx.dataIndex] === total) return false;
        return total > 0 && (vals[ctx.dataIndex] / total) * 360 >= 15;
      },
    },
  },
};

export function getPieOptions(
  onTooltip: (chart: Chart, tooltip: TooltipModel<'pie'>) => void,
): ChartOptions<'pie'> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: CHART_ANIMATION_DURATION_MS },
    plugins: {
      legend: { display: false },
      tooltip: {
        enabled: false,
        external: ({ chart, tooltip }: { chart: Chart; tooltip: TooltipModel<'pie'> }) =>
          onTooltip(chart, tooltip),
      },
      datalabels: {
        color: '#fdfdfd',
        anchor: 'center',
        align: 'center',
        font: { family: 'Inter, sans-serif', size: 11, weight: 600 },
        formatter: (value: number, ctx: DataLabelsContext) => {
          const label = formatChartLabel(ctx.chart.data.labels?.[ctx.dataIndex]);
          return [...label.split(' '), `${value}%`];
        },
        display: (ctx: DataLabelsContext): boolean => {
          const vals = ctx.dataset.data as number[];
          const total = vals.reduce((a, b) => a + b, 0);
          if (vals[ctx.dataIndex] === total) return false;
          return total > 0 && (vals[ctx.dataIndex] / total) * 360 >= 15;
        },
      },
    },
  };
}

// Column layout is identical for the PI and Bonus Period recent-periods tables, so both
// modes of the overview's single auts-table share this one definition (see OverviewTableRow).
export const OVERVIEW_TABLE_COLUMNS: readonly TableColumn<OverviewTableRow>[] = [
  { header: 'Name', cell: (row) => row.code },
  { header: 'Date Created', cell: (row) => formatStartDate(row.createdAt || row.startDate) },
];

export const PI_TABLE_STATUS_CONFIG: TableStatusConfig<OverviewTableRow> = {
  value: (pi) => PI_STATUS_LABELS[pi.status] ?? pi.status,
  activeValue: 'Ongoing',
  activeClasses: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
  inactiveClasses: 'bg-brandGray-50 border-brandGray-100 text-brandGray-800',
  classesMap: {
    Ongoing: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
    Upcoming: 'bg-brandOrange-50 border-brandOrange-100 text-brandOrange-800',
    Computing: 'bg-lightBlue-50 border-lightBlue-100 text-lightBlue-800',
    Completed: 'bg-brandDarkBlue-50 border-brandDarkBlue-100 text-brandDarkBlue-800',
  },
};

export const BP_TABLE_STATUS_CONFIG: TableStatusConfig<OverviewTableRow> = {
  value: (bp) => BONUS_PERIOD_STATUS_LABELS[bp.status] ?? bp.status,
  activeValue: 'Active',
  activeClasses: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
  inactiveClasses: 'bg-brandGray-50 border-brandGray-100 text-brandGray-800',
  classesMap: {
    Active: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
    Upcoming: 'bg-brandWarning-50 border-brandWarning-100 text-brandWarning-800',
    Computing: 'bg-lightBlue-50 border-lightBlue-100 text-lightBlue-800',
    Finalized: 'bg-brandDarkBlue-50 border-brandDarkBlue-100 text-brandDarkBlue-800',
  },
};

export const DASHBOARD_TABS = [
  { label: 'Overview', value: 'overview', allowedRoles: ADMIN_AND_DELIVERY_COACH },
  { label: 'Allocation Trends', value: 'allocation-trends', allowedRoles: ADMIN_DC_AND_STAFFING },
  { label: 'Bonus Expenditure', value: 'bonus-expenditure', allowedRoles: MANAGEMENT_ONLY },
] as const;

export const MONTH_ABBR = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatAllocationMonth(month: number, year: number): string {
  return `${MONTH_ABBR[month - 1] ?? ''} ${year}`;
}

export function getAllocationColors(): readonly string[] {
  return ['#0E9F6E', '#559FE0', '#5850EC', '#020769', '#7E7D7B'];
}

export const ALLOCATION_COLORS = getAllocationColors();

export function getDonutColors(): readonly string[] {
  return [
    cssVar('--color-lightBlue-300'),
    cssVar('--color-brandOrange-300'),
    cssVar('--color-brandSuccess-400'),
  ];
}

export function getMonthlyTotalsColors(): readonly string[] {
  return [
    cssVar('--color-brandSuccess-400'),
    cssVar('--color-lightBlue-400'),
    cssVar('--color-brandOrange-400'),
  ];
}

export const MONTHLY_TOTALS_COLORS = getMonthlyTotalsColors();

export const MONTH_ABBR_TO_FULL: Record<string, string> = {
  JAN: 'January',
  FEB: 'February',
  MAR: 'March',
  APR: 'April',
  MAY: 'May',
  JUN: 'June',
  JUL: 'July',
  AUG: 'August',
  SEP: 'September',
  OCT: 'October',
  NOV: 'November',
  DEC: 'December',
};

export const EMPTY_ALLOCATION_DETAIL: AllocationDetail = {
  monthHeaders: [],
  rows: [],
  monthlyTotals: [],
  grandTotal: 0,
};

export const DOUGHNUT_OPTIONS: ChartOptions<'doughnut'> = {
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: CHART_ANIMATION_DURATION_MS },
  cutout: '80%',
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx) => ` ${String(ctx.label)}: ${ctx.parsed}%`,
      },
    },
    datalabels: { display: () => false },
  },
};

export function getDoughnutOptions(
  onTooltip: (chart: Chart, tooltip: TooltipModel<'doughnut'>) => void,
): ChartOptions<'doughnut'> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: CHART_ANIMATION_DURATION_MS },
    cutout: '80%',
    plugins: {
      legend: { display: false },
      tooltip: {
        enabled: false,
        external: ({ chart, tooltip }: { chart: Chart; tooltip: TooltipModel<'doughnut'> }) =>
          onTooltip(chart, tooltip),
      },
      datalabels: { display: () => false },
    },
  };
}

export const BASE_BADGE_CLASSES =
  'inline-flex items-center justify-center rounded-md px-3 py-0.5 font-inter text-sm font-medium';

export const SENIORITY_ROW_ORDER: SeniorityLevel[] = [
  SeniorityLevel.JuniorAssociate,
  SeniorityLevel.Associate,
  SeniorityLevel.SeniorAssociate,
  SeniorityLevel.Expert,
  SeniorityLevel.Principal,
];

export const SENIORITY_BADGE_CONFIG: Record<SeniorityLevel, { label: string; classes: string }> = {
  [SeniorityLevel.JuniorAssociate]: {
    label: 'Jnr Associate',
    classes: 'bg-lightBlue-50 border border-lightBlue-100 text-lightBlue-800',
  },
  [SeniorityLevel.Associate]: {
    label: 'Associate',
    classes: 'bg-brandOrange-50 border border-brandOrange-100 text-brandOrange-800',
  },
  [SeniorityLevel.SeniorAssociate]: {
    label: 'Snr Associate',
    classes: 'bg-indigo-50 border border-indigo-100 text-indigo-800',
  },
  [SeniorityLevel.Expert]: {
    label: 'Expert',
    classes: 'bg-brandDarkBlue-50 border border-brandDarkBlue-100 text-brandDarkBlue',
  },
  [SeniorityLevel.Principal]: {
    label: 'Principal',
    classes: 'bg-brandSuccess-50 border border-brandSuccess-100 text-brandSuccess-800',
  },
};

export const PROJECT_CATEGORY_ROW_ORDER = [
  'CLIENT',
  'CLIENT_NON_BILLABLE',
  'INTERNAL_APPROVED',
] as const;

export const PROJECT_CATEGORY_BADGE_CONFIG: Record<string, { label: string; classes: string }> = {
  CLIENT: {
    label: 'Client Billable',
    classes: 'bg-brandSuccess-50 border border-brandSuccess-100 text-brandSuccess-800',
  },
  CLIENT_NON_BILLABLE: {
    label: 'Client Non-Billable',
    classes: 'bg-lightBlue-50 border border-lightBlue-100 text-lightBlue-800',
  },
  INTERNAL_APPROVED: {
    label: 'Internal Approved',
    classes: 'bg-indigo-50 border border-indigo-100 text-indigo-800',
  },
};

export function getAllocationProjectColors(): readonly string[] {
  return [
    cssVar('--color-indigo-600'),
    cssVar('--color-teal-800'),
    cssVar('--color-brandBase-400'),
  ];
}

export const ALLOCATION_BAR_OPTIONS: ChartOptions<'bar'> = {
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: CHART_ANIMATION_DURATION_MS },
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx) => ` ${ctx.dataset.label ?? ''}: ${ctx.parsed.y}`,
      },
    },
    datalabels: { display: false },
    annotation: { annotations: {} },
  },
  scales: {
    x: {
      ticks: {
        color: cssVar('--color-brandDarkBlue-300'),
        font: { family: 'Inter, sans-serif', size: 12 },
        padding: 8,
      },
      grid: { display: false },
      border: { display: false },
    },
    y: {
      min: 0,
      ticks: {
        stepSize: 5,
        color: cssVar('--color-brandDarkBlue-300'),
        font: { family: 'Inter, sans-serif', size: 12 },
      },
      grid: { color: cssVar('--color-brandDarkBlue-50') },
      border: { display: false },
    },
  },
};

export function getAllocationBarOptions(
  onTooltip: (chart: Chart, tooltip: TooltipModel<'bar'>) => void,
  dark: boolean,
): ChartOptions<'bar'> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: CHART_ANIMATION_DURATION_MS },
    plugins: {
      legend: { display: false },
      tooltip: {
        enabled: false,
        callbacks: {
          label: (ctx) => ` ${String(ctx.dataset.label ?? '')}: ${ctx.parsed.y ?? 0}`,
        },
        external: ({ chart, tooltip }: { chart: Chart; tooltip: TooltipModel<'bar'> }) =>
          onTooltip(chart, tooltip),
      },
      datalabels: { display: () => false },
      annotation: { annotations: {} },
    },
    scales: {
      x: {
        ticks: {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          color: () => cssVar('--color-brandDarkBlue'),
          font: { family: 'Inter, sans-serif', size: 12 },
        },
        grid: { display: false },
        border: { display: false },
      },
      y: {
        min: 0,
        ticks: {
          precision: 0,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          color: () => cssVar('--color-brandDarkBlue'),
          font: { family: 'Inter, sans-serif', size: 14, weight: 500 },
        },
        // Same grid colour scheme as the overview bar chart (getBarOptions).
        grid: {
          color: dark ? '#383835' : '#e6eaeb',
          display: true,
        },
        border: { display: false },
      },
    },
  };
}

export function getBarOptions(
  onTooltip: (chart: Chart, tooltip: TooltipModel<'bar'>) => void,
  dark: boolean,
): ChartOptions<'bar'> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: CHART_ANIMATION_DURATION_MS },
    plugins: {
      legend: { display: false },
      tooltip: {
        enabled: false,
        external: ({ chart, tooltip }) => onTooltip(chart, tooltip),
      },
      datalabels: { display: false },
      annotation: { annotations: {} },
    },
    scales: {
      x: { display: false },
      y: {
        min: 0,
        max: 100,
        ticks: {
          stepSize: 25,
          callback: (val) => `${val}%`,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          color: () => cssVar('--color-brandDarkBlue'),
          font: { family: 'Inter, sans-serif', size: 14, weight: 500 },
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        grid: { color: dark ? '#383835' : '#e6eaeb', borderDash: [3, 3] } as any,
        border: { display: false },
      },
    },
  };
}

export function formatPiMonthRange(startDate: string, endDate: string | null): string {
  const start = MONTH_ABBR[Number.parseInt(startDate.slice(5, 7), 10) - 1] ?? '';
  if (!endDate) return start;
  const end = MONTH_ABBR[Number.parseInt(endDate.slice(5, 7), 10) - 1] ?? '';
  return `${start}-${end}`;
}

export function getAllocationLegendItems(): readonly { label: string; color: string }[] {
  return SENIORITY_ROW_ORDER.map((level, i) => ({
    label: SENIORITY_BADGE_CONFIG[level].label,
    color: ALLOCATION_COLORS[i] ?? cssVar('--color-brandDarkBlue'),
  }));
}

export const BONUS_CATEGORY_ORDER: readonly string[] = [
  'CLIENT',
  'CLIENT_NON_BILLABLE',
  'INTERNAL_APPROVED',
];

export const EMPTY_BONUS_EXPENDITURE_DETAIL: BonusExpenditureDetail = {
  monthHeaders: [],
  groups: [],
  grandTotalCounts: [],
  grandTotalPiTotal: 0,
};

export const COUNTRY_OPTIONS: FilterOption[] = [
  { value: '', label: 'All' },
  { value: 'GHANA', label: 'Ghana' },
  { value: 'RWANDA', label: 'Rwanda' },
];

export const BONUS_VIEW_MODES: readonly {
  label: string;
  value: BonusViewMode;
  icon: IconName;
}[] = [
  { label: 'Headcount', value: 'headcount', icon: 'users' },
  { label: 'Bonus FTE', value: 'bonus-fte', icon: 'bar-chart-3' },
  { label: 'Max Amount', value: 'max-amount', icon: 'chart-no-axes-column-increasing' },
];

export const OVERVIEW_TABLE_MODES: readonly {
  label: string;
  value: OverviewTableMode;
  iconName?: IconName;
  iconSrc?: string;
}[] = [
  { label: 'Program Increment', value: 'pi', iconName: 'calendar' },
  { label: 'Bonus Period', value: 'bonus-period', iconSrc: 'icons/bonus-period.svg' },
];
