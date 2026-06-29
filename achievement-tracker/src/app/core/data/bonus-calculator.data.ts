import type { TemplateRef } from '@angular/core';
import type { FilterOption } from '@core/types/filter-option.types';
import type { PiEarnedBonusItem } from '@core/types/bonus-scores.types';
import type {
  EmployeeScoreGroup,
  IndividualMonthlyScoreItem,
} from '@core/types/bonus-calculator.types';
import type { TableColumn, TableGroup } from '@core/types/table.types';
import type { TabItem } from '@core/types/tab-nav.types';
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

export function buildMonthlyScoreColumns(
  nameTpl: TemplateRef<{ $implicit: IndividualMonthlyScoreItem }>,
  isFinance: boolean,
): TableColumn<IndividualMonthlyScoreItem>[] {
  const nameColumn: TableColumn<IndividualMonthlyScoreItem> = {
    kind: 'template',
    header: 'Employee Name',
    templateRef: nameTpl,
    colWidth: 'w-64',
  };

  if (isFinance) {
    return [
      nameColumn,
      {
        header: 'Position',
        cell: (item) => SENIORITY_LABELS[item.seniorityLevel] ?? item.seniorityLevel,
        colWidth: 'w-44',
      },
      {
        header: 'Max Bonus per Position',
        cell: (item) => (item.maxBonus == null ? '—' : String(item.maxBonus)),
        colWidth: 'w-44',
      },
      {
        header: 'Bonus Scores',
        cell: (item) => `${item.weightedAmount.toFixed(2)}%`,
        colWidth: 'w-36',
      },
    ];
  }

  return [
    nameColumn,
    { header: 'Project', cell: (item) => item.project.name, colWidth: 'w-48' },
    {
      header: 'Position',
      cell: (item) => SENIORITY_LABELS[item.seniorityLevel] ?? item.seniorityLevel,
      colWidth: 'w-44',
    },
    { header: 'Capacity', cell: (item) => `${item.capacityPercent}%`, colWidth: 'w-32' },
    {
      header: 'Project Score',
      cell: (item) => `${item.pta.taScore.toFixed(2)}%`,
      colWidth: 'w-32',
    },
    {
      header: 'Attained Bonus',
      cell: (item) => `${item.weightedAmount.toFixed(2)}%`,
      colWidth: 'w-36',
    },
  ];
}

export const BONUS_CALCULATOR_TABS: TabItem[] = [
  { label: 'Staffing', route: '/bonus-calculator/staffing', queryParamsHandling: 'preserve' },
  { label: 'Finance', route: '/bonus-calculator/finance', queryParamsHandling: 'preserve' },
];

export const BONUS_SCORES_TABS: TabItem[] = [
  {
    label: 'Staffing',
    route: '/bonus-calculator/bonus-scores/staffing',
    queryParamsHandling: 'preserve',
  },
  {
    label: 'Finance',
    route: '/bonus-calculator/bonus-scores/finance',
    queryParamsHandling: 'preserve',
  },
];

export function buildMonthlyScoreTableGroups(
  scores: EmployeeScoreGroup[],
): TableGroup<IndividualMonthlyScoreItem>[] {
  return scores.map((g) => ({
    groupId: g.employeeId,
    primary: g.primary,
    extras: g.extras,
  }));
}
