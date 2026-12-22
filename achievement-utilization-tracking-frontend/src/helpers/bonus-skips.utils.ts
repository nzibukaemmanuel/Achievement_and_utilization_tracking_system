import type { BonusComputeSkip, BonusSkipReason } from '@core/types/bonus-calculator.types';
import type { FilterOption } from '@core/types/filter-option.types';
import type { ClockItSyncRange } from '@core/types/resource.types';

export type BonusSkipReasonInfo = {
  /** What happened to the row. */
  label: string;
  /** What to do about it. */
  hint: string;
};

export const BONUS_SKIP_REASONS: Record<BonusSkipReason, BonusSkipReasonInfo> = {
  NO_TARGET_ACHIEVEMENT: {
    label: 'No target achievement for this project',
    hint: 'Compute the project target achievement for this period, then calculate again.',
  },
  NO_CLOCKIT_HOURS: {
    label: 'No Clock-IT hours logged',
    hint: 'Sync the missing Clock-IT data, then calculate again.',
  },
  NO_SENIORITY_LEVEL: {
    label: 'No seniority level set',
    hint: 'Set the employee’s position in Resource Management and sync employees.',
  },
  POSITION_NOT_ELIGIBLE: {
    label: 'Position is not eligible for the bonus',
    hint: 'No action needed unless this position should be eligible; then enable it in Bonus Configuration.',
  },
  BILLABILITY_NOT_SET: {
    label: 'Billability is not set in Resource Management',
    hint: 'Set Billable or Not Billable on the assignment in Resource Management, then sync.',
  },
  BILLABILITY_UNKNOWN: {
    label: 'Billability value is not recognised',
    hint: 'Use Billable or Not_Billable in Resource Management, then sync.',
  },
  LEVEL_AMOUNT_MISSING: {
    label: 'No bonus amount is set for this level',
    hint: 'Set the bonus amounts for this level in Bonus Configuration, then calculate again.',
  },
  CAPACITY_OVER_100: {
    label: 'Over 100% capacity',
    hint: 'This person is over 100% across projects this month. Fix the capacities in RMS, then recalculate.',
  },
};

/** Label of the detail value, per reason. Reasons not listed have no detail to show. */
const DETAIL_LABELS: Partial<Record<BonusSkipReason, string>> = {
  POSITION_NOT_ELIGIBLE: 'Position',
  LEVEL_AMOUNT_MISSING: 'Level',
  BILLABILITY_UNKNOWN: 'Received',
};

export type BonusSkipGroup = {
  key: string;
  /** Unique per group, so a table can track its rows. */
  id: string;
  employee: string;
  /** The project's id, for actions that work on one project. */
  projectId: string;
  project: string;
  reason: BonusSkipReason;
  info: BonusSkipReasonInfo;
  detail: string | null;
  /** "MM/YYYY" labels, oldest first, each month once. Empty when the whole project was skipped. */
  months: string[];
};

const MONTHS_PER_YEAR = 100;

/** A month as one number (year * 100 + month) so months sort and compare by value. */
function monthValue(skip: BonusComputeSkip): number | null {
  if (skip.periodMonth === null || skip.periodYear === null) return null;
  return skip.periodYear * MONTHS_PER_YEAR + skip.periodMonth;
}

function monthLabel(value: number): string {
  const month = value % MONTHS_PER_YEAR;
  return `${String(month).padStart(2, '0')}/${Math.floor(value / MONTHS_PER_YEAR)}`;
}

/** Reasons whose detail already reads on its own (a total like "160%"), so it gets no label. */
const BARE_DETAIL_REASONS: ReadonlySet<BonusSkipReason> = new Set(['CAPACITY_OVER_100']);

function detailText(skip: BonusComputeSkip): string | null {
  if (!skip.detail) return null;
  if (BARE_DETAIL_REASONS.has(skip.reason)) return skip.detail;
  const label = DETAIL_LABELS[skip.reason];
  return label ? `${label}: ${skip.detail}` : null;
}

/**
 * Groups skipped rows per employee, project, reason and detail, combining their months into one
 * list that runs oldest to newest and names each month once.
 */
export function groupBonusSkips(skips: readonly BonusComputeSkip[]): BonusSkipGroup[] {
  const groups = new Map<string, BonusSkipGroup>();
  const monthsByGroup = new Map<string, Set<number>>();
  for (const skip of skips) {
    const detail = detailText(skip);
    const key = `${skip.employee.id}|${skip.project.id}|${skip.reason}|${detail ?? ''}`;
    let group = groups.get(key);
    if (!group) {
      group = {
        key,
        id: key,
        employee: skip.employee.fullName,
        projectId: skip.project.id,
        project: skip.project.name,
        reason: skip.reason,
        info: BONUS_SKIP_REASONS[skip.reason],
        detail,
        months: [],
      };
      groups.set(key, group);
      monthsByGroup.set(key, new Set());
    }
    const month = monthValue(skip);
    if (month !== null) monthsByGroup.get(key)?.add(month);
  }
  for (const [key, group] of groups) {
    group.months = [...(monthsByGroup.get(key) ?? [])].sort((a, b) => a - b).map(monthLabel);
  }
  return [...groups.values()];
}

/**
 * A row's skipped months as dates for display: "MM/YYYY - MM/YYYY" from its first month to its last,
 * or just "MM/YYYY" for a single month. Null when the row names no month (a whole-project skip).
 */
export function formatSkipDates(months: readonly string[]): string | null {
  if (months.length === 0) return null;
  const first = months[0];
  const last = months[months.length - 1];
  return first === last ? first : `${first} - ${last}`;
}

/** A row skipped for having no Clock-IT hours is the skip a Clock-IT re-sync can fix. */
const RESYNC_REASON: BonusSkipReason = 'NO_CLOCKIT_HOURS';

/** True when the row's skip is one a Clock-IT re-sync can fix, so it shows a Re-sync button. */
export function canResyncBonusSkip(group: Pick<BonusSkipGroup, 'reason'>): boolean {
  return group.reason === RESYNC_REASON;
}

/**
 * The dates a Clock-IT re-sync should cover for a row: from the first day of its earliest skipped
 * month to the last day of its latest one. Null when the row names no month (a whole-project skip).
 */
export function clockItRangeForSkip(
  group: Pick<BonusSkipGroup, 'months'>,
): ClockItSyncRange | null {
  if (group.months.length === 0) return null;
  const [firstMonth, firstYear] = group.months[0].split('/').map(Number);
  const [lastMonth, lastYear] = group.months[group.months.length - 1].split('/').map(Number);
  const lastDay = new Date(lastYear, lastMonth, 0).getDate();
  const pad = (value: number): string => String(value).padStart(2, '0');
  return {
    from: `${firstYear}-${pad(firstMonth)}-01`,
    to: `${lastYear}-${pad(lastMonth)}-${pad(lastDay)}`,
  };
}

/**
 * Billability filter values for the skipped-rows list: the two billability reasons only. An empty
 * value shows every row.
 */
export const SKIP_BILLABILITY_FILTERS = {
  notSet: 'BILLABILITY_NOT_SET',
  unrecognised: 'BILLABILITY_UNKNOWN',
} as const;

export const SKIP_BILLABILITY_OPTIONS: readonly FilterOption[] = [
  { value: SKIP_BILLABILITY_FILTERS.notSet, label: 'Not Set' },
  { value: SKIP_BILLABILITY_FILTERS.unrecognised, label: 'Not recognised' },
];

/** Keeps the groups whose employee name contains the search term and that match the billability filter. */
export function filterBonusSkipGroups(
  groups: readonly BonusSkipGroup[],
  search: string,
  billability: string,
): BonusSkipGroup[] {
  const term = search.trim().toLowerCase();
  return groups.filter((group) => {
    if (term !== '' && !group.employee.toLowerCase().includes(term)) return false;
    if (billability === '') return true;
    return group.reason === billability;
  });
}

/** The tab that lists every skipped row, whatever its reason. */
export const ALL_SKIPS_TAB = 'ALL';

export type SkipTabValue = typeof ALL_SKIPS_TAB | BonusSkipReason;

/** Keeps the groups of one reason. The "all" tab keeps every group. */
export function filterBonusSkipGroupsByTab(
  groups: readonly BonusSkipGroup[],
  tab: SkipTabValue,
): BonusSkipGroup[] {
  return tab === ALL_SKIPS_TAB ? [...groups] : groups.filter((group) => group.reason === tab);
}

/** Short tab titles, one per reason. */
export const BONUS_SKIP_TAB_LABELS: Record<BonusSkipReason, string> = {
  NO_TARGET_ACHIEVEMENT: 'No target achievement',
  NO_CLOCKIT_HOURS: 'No Clock-IT hours',
  NO_SENIORITY_LEVEL: 'No seniority level',
  POSITION_NOT_ELIGIBLE: 'Position not eligible',
  BILLABILITY_NOT_SET: 'Billability not set',
  BILLABILITY_UNKNOWN: 'Billability unknown',
  LEVEL_AMOUNT_MISSING: 'No level amount',
  CAPACITY_OVER_100: 'Over 100% capacity',
};

export type SkipTab = {
  value: SkipTabValue;
  /** The tab title with how many rows it holds, e.g. "No Clock-IT hours (12)". */
  label: string;
  count: number;
};

/**
 * One tab per reason that has rows, in the order the reasons are declared, after an "All" tab.
 * Reasons with no rows get no tab, so the tabs follow the data.
 */
export function buildSkipTabs(groups: readonly BonusSkipGroup[]): SkipTab[] {
  const counts = new Map<BonusSkipReason, number>();
  for (const group of groups) counts.set(group.reason, (counts.get(group.reason) ?? 0) + 1);
  const reasonTabs = (Object.keys(BONUS_SKIP_REASONS) as BonusSkipReason[])
    .filter((reason) => counts.has(reason))
    .map((reason) => {
      const count = counts.get(reason) ?? 0;
      return { value: reason, label: `${BONUS_SKIP_TAB_LABELS[reason]} (${count})`, count };
    });
  return [
    { value: ALL_SKIPS_TAB, label: `All (${groups.length})`, count: groups.length },
    ...reasonTabs,
  ];
}

/** "MM/YYYY" as one number (year * 100 + month), so months compare by value. */
function labelValue(label: string): number {
  const [month, year] = label.split('/').map(Number);
  return year * MONTHS_PER_YEAR + month;
}

/**
 * The dates one Clock-IT re-sync should cover for several rows: from the first day of the earliest
 * month any of them names to the last day of the latest. Null when none of them names a month.
 */
export function clockItRangeForSkips(
  groups: readonly Pick<BonusSkipGroup, 'months'>[],
): ClockItSyncRange | null {
  const months = [...new Set(groups.flatMap((group) => group.months))].sort(
    (a, b) => labelValue(a) - labelValue(b),
  );
  return clockItRangeForSkip({ months });
}

/**
 * Describes how many rows a calculation skipped. The backend total counts one record per month,
 * while the skipped rows page groups the months of an employee and project into one row, so both
 * numbers are shown when they differ: "209 skipped records (121 grouped rows)".
 */
export function formatSkipCounts(total: number, grouped: number): string {
  const records = `${total} skipped ${total === 1 ? 'record' : 'records'}`;
  if (total <= grouped) return records;
  return `${records} (${grouped} grouped ${grouped === 1 ? 'row' : 'rows'})`;
}
