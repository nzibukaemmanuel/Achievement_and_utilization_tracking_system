import type { BonusComputeSkip } from '@core/types/bonus-calculator.types';
import type {
  BonusScoreExportRow,
  BonusScoreExportWarning,
  BonusScoresExportFormat,
  BonusScoresExportPayload,
  EarnedBonusItem,
} from '@core/types/bonus-scores.types';
import { SENIORITY_LABELS } from '@core/data/bonus-calculator.data';
import { COUNTRY_FROM_BACKEND } from '@core/data/resource.data';
import { formatSkipDates, groupBonusSkips } from '@helpers/bonus-skips.utils';

/** Shown in a cell that has nothing to show, as the page does. */
export const EXPORT_EMPTY_CELL = '—';

export const BONUS_SCORES_EXPORT_HEADERS = [
  'Employee Name',
  'Project',
  'Position',
  'Country',
  'Bonus Score',
] as const;

export const BONUS_SCORES_WARNING_HEADERS = [
  'Employee Name',
  'Project',
  'Warning',
  'Suggested Action',
  'Dates',
] as const;

export const BONUS_SCORES_EXPORT_FORMATS: readonly {
  label: string;
  format: BonusScoresExportFormat;
}[] = [
  { label: 'Excel (.xlsx)', format: 'excel' },
  { label: 'PDF (.pdf)', format: 'pdf' },
];

export type BonusScoresExportFilters = { project: string; country: string; search: string };

export type BonusScoresExportSource = {
  periodCode: string;
  periodLabel: string;
  /** The bonuses the page's filters leave, already filtered. */
  bonuses: readonly EarnedBonusItem[];
  skips: readonly BonusComputeSkip[];
  projectMap: ReadonlyMap<string, string>;
  seniorityMap: ReadonlyMap<string, string>;
  filters: BonusScoresExportFilters;
  generatedAt: string;
};

/** One bonus score as the page's table shows it. */
export function toBonusScoreExportRow(
  bonus: EarnedBonusItem,
  projectMap: ReadonlyMap<string, string>,
  seniorityMap: ReadonlyMap<string, string>,
): BonusScoreExportRow {
  const rawPosition = seniorityMap.get(bonus.employee.id) ?? '';
  return {
    employeeName: bonus.employee.fullName,
    project: projectMap.get(bonus.employee.id) ?? EXPORT_EMPTY_CELL,
    position: (SENIORITY_LABELS[rawPosition] ?? rawPosition) || EXPORT_EMPTY_CELL,
    country: COUNTRY_FROM_BACKEND[bonus.employee.country] ?? EXPORT_EMPTY_CELL,
    bonusScore: `${bonus.score.toFixed(2)}%`,
  };
}

/** The calculation's skipped rows as warnings, one per employee, project and reason. */
export function toBonusScoreExportWarnings(
  skips: readonly BonusComputeSkip[],
): BonusScoreExportWarning[] {
  return groupBonusSkips(skips).map((group) => ({
    employeeName: group.employee,
    project: group.project,
    reason: group.detail ? `${group.info.label} (${group.detail})` : group.info.label,
    action: group.info.hint,
    dates: formatSkipDates(group.months) ?? EXPORT_EMPTY_CELL,
  }));
}

/** Names the filters in effect, so the file says what it covers. */
export function describeAppliedFilters(filters: BonusScoresExportFilters): string[] {
  const applied: string[] = [];
  if (filters.search.trim()) applied.push(`Search: ${filters.search.trim()}`);
  if (filters.project) applied.push(`Project: ${filters.project}`);
  if (filters.country) applied.push(`Country: ${filters.country}`);
  return applied;
}

export function buildBonusScoresExportPayload(
  source: BonusScoresExportSource,
): BonusScoresExportPayload {
  return {
    periodCode: source.periodCode,
    periodLabel: source.periodLabel,
    appliedFilters: describeAppliedFilters(source.filters),
    rows: source.bonuses.map((b) =>
      toBonusScoreExportRow(b, source.projectMap, source.seniorityMap),
    ),
    warnings: toBonusScoreExportWarnings(source.skips),
    generatedAt: source.generatedAt,
  };
}

/** File name without its extension, e.g. "bonus-scores-BP1". */
export function bonusScoresExportBaseName(periodCode: string): string {
  const code = periodCode
    .trim()
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/(?:^-)|(?:-$)/g, '');
  return code ? `bonus-scores-${code}` : 'bonus-scores';
}
