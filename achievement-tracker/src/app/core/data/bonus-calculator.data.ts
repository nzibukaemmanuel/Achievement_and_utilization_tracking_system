import type { TemplateRef } from '@angular/core';
import type { FilterOption } from '@core/types/filter-option.types';
import type { PiEarnedBonusItem } from '@core/types/bonus-scores.types';
import type {
  EmployeeScoreGroup,
  IndividualMonthlyScoreItem,
} from '@core/types/bonus-calculator.types';
import type { TableColumn, TableGroup } from '@core/types/table.types';
import { MONTH_NAMES } from './date.data';

export const MONTH_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All Months' },
  ...MONTH_NAMES.map((name, index) => ({ value: String(index + 1), label: name })),
];

export const SENIORITY_LABELS: Record<string, string> = {
  PR: 'Principal',
  SA: 'Senior Associate',
  JA: 'Junior Associate',
  EX: 'Expert',
  AS: 'Associate',
};

export function buildBonusScoresColumns(
  nameTpl: TemplateRef<{ $implicit: PiEarnedBonusItem }>,
  chevronTpl: TemplateRef<{ $implicit: PiEarnedBonusItem }>,
  projectMap: Map<string, string>,
  seniorityMap: Map<string, string>,
): TableColumn<PiEarnedBonusItem>[] {
  return [
    { kind: 'template', header: 'Employee Name', templateRef: nameTpl, colWidth: 'w-64' },
    { header: 'Project', cell: (b) => projectMap.get(b.employee.id) ?? '—', colWidth: 'w-44' },
    {
      header: 'Position',
      cell: (b) => {
        const raw = seniorityMap.get(b.employee.id) ?? '';
        return (SENIORITY_LABELS[raw] ?? raw) || '—';
      },
      colWidth: 'w-44',
    },
    { header: 'Bonus Scores', cell: (b) => `${b.score.toFixed(2)}%`, colWidth: 'w-40' },
    { kind: 'template', header: '', templateRef: chevronTpl, colWidth: 'w-12' },
  ];
}

export function buildMonthlyScoreTableGroups(
  scores: EmployeeScoreGroup[],
): TableGroup<IndividualMonthlyScoreItem>[] {
  return scores.map((g) => ({
    groupId: g.employeeId,
    primary: g.primary,
    extras: g.extras,
  }));
}
