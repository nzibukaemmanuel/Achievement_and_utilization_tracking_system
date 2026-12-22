import { MONTH_NAMES } from '@core/data/date.data';
import type { ClockItUnmatchedRow } from '@core/types/clock-it.types';
import type { FilterOption } from '@core/types/filter-option.types';
import type { ClockItUnmatchedEntry, ClockItUnmatchedReason } from '@core/types/resource.types';
import { formatDateShort } from '@helpers/date.utils';

/** What a missing value shows as in the table, e.g. the AUTS project when it was not found. */
export const UNMATCHED_EMPTY_VALUE = '—';

/** How many years the year filter lists, counting back from the current one. */
export const UNMATCHED_YEAR_SPAN = 5;

export const UNMATCHED_REASON_LABELS: Record<ClockItUnmatchedReason, string> = {
  EMPLOYEE_NOT_FOUND: 'Employee not in AUTS',
  PROJECT_NOT_FOUND: 'Project not in AUTS',
};

/** The label for a reason; a reason the app does not know yet shows as it came. */
export const unmatchedReasonLabel = (reason: string): string =>
  UNMATCHED_REASON_LABELS[reason as ClockItUnmatchedReason] ?? reason;

/** The year filter: the current year and the ones before it, newest first. */
export const unmatchedYearOptions = (now: Date = new Date()): FilterOption[] =>
  Array.from({ length: UNMATCHED_YEAR_SPAN }, (_, i) => {
    const year = String(now.getFullYear() - i);
    return { value: year, label: year };
  });

/** The month filter, with the month number (1-12) as the value, as the backend takes it. */
export const unmatchedMonthOptions = (): FilterOption[] =>
  MONTH_NAMES.map((name, i) => ({ value: String(i + 1), label: name }));

/** A filter dropdown's value as the number the query takes, or null when none is picked. */
export const toFilterNumber = (value: string | null | undefined): number | null => {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : null;
};

const formatCreatedAt = (createdAt: string | null): string => {
  if (!createdAt) return UNMATCHED_EMPTY_VALUE;
  return Number.isNaN(new Date(createdAt).getTime())
    ? UNMATCHED_EMPTY_VALUE
    : formatDateShort(createdAt);
};

export function mapUnmatchedEntry(entry: ClockItUnmatchedEntry): ClockItUnmatchedRow {
  const projectName = entry.project?.name ?? '';
  return {
    id: entry.id,
    clockitEmployeeId: entry.clockitEmployeeId,
    clockitProjectId: entry.clockitProjectId,
    projectName: projectName === '' ? UNMATCHED_EMPTY_VALUE : projectName,
    period: `${MONTH_NAMES[entry.periodMonth - 1] ?? entry.periodMonth}-${entry.periodYear}`,
    reasonLabel: unmatchedReasonLabel(entry.reason),
    createdAt: formatCreatedAt(entry.createdAt),
  };
}
