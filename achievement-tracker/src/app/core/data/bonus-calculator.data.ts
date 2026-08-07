import type { TemplateRef } from '@angular/core';
import type { FilterOption } from '@core/types/filter-option.types';
import type { EarnedBonusItem, MonthlyEarnedBonusItem } from '@core/types/bonus-scores.types';
import type {
  CapEditState,
  EmployeeScoreGroup,
  IndividualMonthlyScoreItem,
  SalaryEditState,
} from '@core/types/bonus-calculator.types';
import type { TableColumn, TableGroup } from '@core/types/table.types';
import type { TabItem } from '@core/types/tab-nav.types';
import type { BonusDetailRow } from '@shared/components/add-modal/add-modal.component';
import { StaffingView } from '@core/enums/staffing-view.enum';
import { COUNTRY_FROM_BACKEND } from '@core/data/resource.data';
import { MONTH_NAMES } from './date.data';

export const MONTH_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All Months' },
  ...MONTH_NAMES.map((name, index) => ({ value: String(index + 1), label: name })),
];

export const STAFFING_VIEW_MODES: readonly {
  label: string;
  value: StaffingView;
}[] = [
  { label: 'Monthly Earned Bonus', value: StaffingView.Bonuses },
  { label: 'Monthly Project Scores', value: StaffingView.Scores },
  { label: 'Bonus Scores', value: StaffingView.BonusScores },
];

export const SENIORITY_LABELS: Record<string, string> = {
  PR: 'Principal',
  SA: 'Senior Associate',
  JA: 'Junior Associate',
  EX: 'Expert',
  AS: 'Associate',
};

export function buildBonusScoresColumns(
  nameTpl: TemplateRef<{ $implicit: EarnedBonusItem }>,
  chevronTpl: TemplateRef<{ $implicit: EarnedBonusItem }>,
  projectMap: Map<string, string>,
  seniorityMap: Map<string, string>,
): TableColumn<EarnedBonusItem>[] {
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
    {
      header: 'Country',
      cell: (b) => COUNTRY_FROM_BACKEND[b.employee.country] ?? '—',
      colWidth: 'w-32',
    },
    { header: 'Bonus Scores', cell: (b) => `${b.score.toFixed(2)}%`, colWidth: 'w-40' },
    { kind: 'template', header: '', templateRef: chevronTpl, colWidth: 'w-12' },
  ];
}

export function buildMonthlyScoreColumns(
  nameTpl: TemplateRef<{ $implicit: IndividualMonthlyScoreItem }>,
  isFinance = false,
  maxPercentOfSalaryMap: Map<string, number> = new Map(),
  maxBonusMap: Map<string, number> = new Map(),
  editState?: SalaryEditState,
): TableColumn<IndividualMonthlyScoreItem>[] {
  if (isFinance) {
    const maxPercentColumn: TableColumn<IndividualMonthlyScoreItem> = editState?.isEditingSalary
      ? {
          kind: 'score',
          header: 'Max Salary',
          cell: (item) => editState.salaryEdits[item.employee.id] ?? '',
          onInput: (item, value) => editState.onSalaryEdit(item.employee.id, value),
          error: (item) => editState.salaryEditErrors[item.employee.id] || null,
          placeholder: 'e.g., 12.5',
          colWidth: 'w-40',
        }
      : {
          header: 'Max Salary',
          cell: (item) => {
            const value = maxPercentOfSalaryMap.get(item.employee.id);
            return value == null ? '—' : String(value);
          },
          colWidth: 'w-40',
        };

    return [
      { kind: 'template', header: 'Employee Name', templateRef: nameTpl, colWidth: 'w-64' },
      {
        header: 'Position',
        cell: (item) => SENIORITY_LABELS[item.seniorityLevel] ?? item.seniorityLevel,
        colWidth: 'w-44',
      },
      {
        header: 'Country',
        cell: (item) => COUNTRY_FROM_BACKEND[item.employee.country] ?? '—',
        colWidth: 'w-32',
      },
      {
        header: 'Max Amount',
        cell: (item) => {
          const value = maxBonusMap.get(item.employee.id);
          return value == null ? '—' : String(value);
        },
        colWidth: 'w-36',
      },
      maxPercentColumn,
      { header: 'Bonus Scores', cell: (item) => `${item.score.toFixed(2)}%`, colWidth: 'w-36' },
    ];
  }

  return [
    { kind: 'template', header: 'Employee Name', templateRef: nameTpl, colWidth: 'w-64' },
    { header: 'Project', cell: (item) => item.project.name, colWidth: 'w-48' },
    {
      header: 'Position',
      cell: (item) => SENIORITY_LABELS[item.seniorityLevel] ?? item.seniorityLevel,
      colWidth: 'w-44',
    },
    {
      header: 'Country',
      cell: (item) => COUNTRY_FROM_BACKEND[item.employee.country] ?? '—',
      colWidth: 'w-32',
    },
    { header: 'Capacity', cell: (item) => `${item.capacityPercent}%`, colWidth: 'w-32' },
    {
      header: 'Project Score',
      cell: (item) => `${item.pta.taScore.toFixed(2)}%`,
      colWidth: 'w-32',
    },
    {
      header: 'Attained Bonus',
      cell: (item) => `${item.score.toFixed(2)}%`,
      colWidth: 'w-36',
    },
  ];
}

export const BONUS_CALCULATOR_TABS: TabItem[] = [
  {
    label: 'Staffing',
    route: '/bonus-calculator/staffing',
    queryParamsHandling: 'preserve',
  },
  {
    label: 'Finance',
    route: '/bonus-calculator/finance',
    queryParamsHandling: 'preserve',
  },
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

/** Groups the backend's flat monthly-earned-bonus list by employee, oldest entry first as primary. */
export function buildCapOverrideTableGroups(
  items: MonthlyEarnedBonusItem[],
): TableGroup<MonthlyEarnedBonusItem>[] {
  const byEmployee = new Map<string, MonthlyEarnedBonusItem[]>();
  for (const item of items) {
    const existing = byEmployee.get(item.employee.id);
    if (existing) existing.push(item);
    else byEmployee.set(item.employee.id, [item]);
  }

  return [...byEmployee.entries()].map(([employeeId, entries]) => {
    const [primary, ...extras] = [...entries].sort(
      (a, b) => a.periodYear - b.periodYear || a.periodMonth - b.periodMonth,
    );
    return { groupId: employeeId, primary, extras };
  });
}

export function buildCapOverrideColumns(
  nameTpl: TemplateRef<{ $implicit: MonthlyEarnedBonusItem }>,
  editState?: CapEditState,
): TableColumn<MonthlyEarnedBonusItem>[] {
  const capColumn: TableColumn<MonthlyEarnedBonusItem> = editState
    ? {
        kind: 'score',
        header: 'Max Bonus Cap',
        cell: (item) => editState.capEdits[item.id] ?? String(item.maxBonus),
        onInput: (item, value) => editState.onCapEdit(item.id, value),
        error: (item) => editState.capEditErrors[item.id] || null,
        placeholder: 'e.g., 5000',
        colWidth: 'w-40',
      }
    : {
        header: 'Max Bonus Cap',
        cell: (item) => String(item.maxBonus),
        colWidth: 'w-40',
      };

  return [
    { kind: 'template', header: 'Employee', templateRef: nameTpl, colWidth: 'w-60' },
    {
      header: 'Month',
      cell: (item) => MONTH_NAMES[item.periodMonth - 1] ?? '',
      colWidth: 'w-32',
    },
    {
      header: 'Position',
      cell: (item) => SENIORITY_LABELS[item.seniorityLevel] ?? item.seniorityLevel,
      colWidth: 'w-40',
    },
    {
      header: 'Country',
      cell: (item) => COUNTRY_FROM_BACKEND[item.employee.country] ?? '—',
      colWidth: 'w-32',
    },
    {
      header: 'Score',
      cell: (item) => `${item.score.toFixed(2)}%`,
      colWidth: 'w-28',
    },
    capColumn,
  ];
}

/** Sorts an employee's monthly earned bonuses into chronological breakdown rows. */
export function buildBonusDetailRows(
  monthlyEarnedBonuses: MonthlyEarnedBonusItem[],
): BonusDetailRow[] {
  return [...monthlyEarnedBonuses]
    .sort((a, b) => a.periodYear - b.periodYear || a.periodMonth - b.periodMonth)
    .map((item) => ({
      month: MONTH_NAMES[item.periodMonth - 1] ?? '',
      maxBonus: String(item.maxBonus),
      bonus: `${item.score.toFixed(2)}%`,
    }));
}
