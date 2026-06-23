import type { Chart, ChartOptions, TooltipModel } from 'chart.js';
import type { Context as DataLabelsContext } from 'chartjs-plugin-datalabels';
import { cssVar } from '@helpers/css-var.utils';
import type { BarTooltipState, DashboardPiRow } from '@core/types/dashboard.types';
import type { TableColumn, TableStatusConfig } from '@core/types/table.types';
import { SeniorityLevel } from '@core/types/seniority-level.types';
import { PI_STATUS_LABELS } from '@core/data/pi.data';
import { formatStartDate } from '@helpers/date.utils';
import type { FilterOption } from '@core/types/filter-option.types';

export const INITIAL_BAR_TOOLTIP_STATE: BarTooltipState = {
  visible: false,
  name: '',
  value: 0,
  top: 0,
  left: 0,
};

export function getBarColors(): readonly string[] {
  return [
    cssVar('--color-brandDarkBlue'),
    cssVar('--color-brandDarkBlue-300'),
    cssVar('--color-brandOrange-300'),
    cssVar('--color-brandDarkBlue-100'),
    cssVar('--color-brandOrange-800'),
    cssVar('--color-brandGray-200'),
  ];
}

export function getPieColors(): readonly string[] {
  return [
    cssVar('--color-brandDarkBlue'),
    cssVar('--color-purple-600'),
    cssVar('--color-teal-400'),
  ];
}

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
  animation: { duration: 400 },
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx) => ` ${ctx.parsed}%`,
      },
    },
    datalabels: {
      color: '#ffffff',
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
        return total > 0 && (vals[ctx.dataIndex] / total) * 360 >= 15;
      },
    },
  },
};

export const PI_TABLE_COLUMNS: readonly TableColumn<DashboardPiRow>[] = [
  { header: 'Name', cell: (pi) => pi.code },
  { header: 'Date Created', cell: (pi) => formatStartDate(pi.createdAt || pi.startDate) },
];

export const PI_TABLE_STATUS_CONFIG: TableStatusConfig<DashboardPiRow> = {
  value: (pi) => PI_STATUS_LABELS[pi.status] ?? pi.status,
  activeValue: 'Ongoing',
  activeClasses: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
  inactiveClasses: 'bg-brandGray-50 border-brandGray-100 text-brandGray-800',
  classesMap: {
    Ongoing: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
    Upcoming: 'bg-brandWarning-50 border-brandWarning-100 text-brandWarning-800',
    Computing: 'bg-lightBlue-50 border-lightBlue-100 text-lightBlue-800',
    Completed: 'bg-brandDarkBlue-50 border-brandDarkBlue-100 text-brandDarkBlue-800',
  },
};

export const DASHBOARD_TABS = [
  { label: 'Overview', value: 'overview' },
  { label: 'Allocation Trends', value: 'allocation-trends' },
  { label: 'Bonus Expenditure', value: 'bonus-expenditure' },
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

export function getDonutColors(): readonly string[] {
  return ['#7DBFF8', '#FF7B33', '#31C48D'];
}

export const DOUGHNUT_OPTIONS: ChartOptions<'doughnut'> = {
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: 400 },
  cutout: '80%',
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx) => ` ${String(ctx.label)}: ${ctx.parsed}%`,
      },
    },
    datalabels: { display: false },
  },
};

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
    classes: 'bg-brandSuccess-50 border border-brandSuccess-100 text-brandSuccess-800',
  },
  [SeniorityLevel.Associate]: {
    label: 'Associate',
    classes: 'bg-lightBlue-50 border border-lightBlue-100 text-lightBlue-800',
  },
  [SeniorityLevel.SeniorAssociate]: {
    label: 'Snr Associate',
    classes: 'bg-indigo-50 border border-indigo-100 text-indigo-800',
  },
  [SeniorityLevel.Expert]: {
    label: 'Expert',
    classes: 'bg-brandOrange-50 border border-brandOrange-100 text-brandOrange-800',
  },
  [SeniorityLevel.Principal]: {
    label: 'Principal',
    classes: 'bg-brandDarkBlue-50 border border-brandDarkBlue-100 text-brandDarkBlue',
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
  animation: { duration: 400 },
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

export function getBarOptions(
  data: number[],
  onTooltip: (chart: Chart, tooltip: TooltipModel<'bar'>) => void,
): ChartOptions<'bar'> {
  const avg = data.length ? Math.round(data.reduce((sum, v) => sum + v, 0) / data.length) : 0;

  return {
    responsive: true,
    maintainAspectRatio: false,
    layout: { padding: { top: 24 } },
    animation: { duration: 400 },
    plugins: {
      legend: { display: false },
      tooltip: {
        enabled: false,
        external: ({ chart, tooltip }) => onTooltip(chart, tooltip),
      },
      datalabels: { display: false },
      annotation: {
        annotations: data.length
          ? {
              avgLine: {
                type: 'line' as const,
                yMin: avg,
                yMax: avg,
                borderColor: cssVar('--color-teal-400'),
                borderWidth: 2,
                borderDash: [5, 5],
              },
            }
          : {},
      },
    },
    scales: {
      x: { display: false },
      y: {
        min: 0,
        max: 100,
        ticks: {
          stepSize: 25,
          callback: (val) => `${val}%`,
          color: cssVar('--color-brandDarkBlue'),
          font: { family: 'Inter, sans-serif', size: 14, weight: 500 },
        },
        grid: { color: cssVar('--color-brandDarkBlue-50') },
        border: { display: false },
      },
    },
  };
}

export const COUNTRY_OPTIONS: FilterOption[] = [
  { value: '', label: 'All' },
  { value: 'GHANA', label: 'Ghana' },
  { value: 'RWANDA', label: 'Rwanda' },
];
