import type { TemplateRef } from '@angular/core';
import type { TableColumn } from '@core/types/table.types';
import type { BonusConfigEntry } from '@core/types/bonus-configuration.types';

export const BONUS_CONFIG_PAGE_SIZE = 10;

export const SENIORITY_DISPLAY_NAMES: Record<string, string> = {
  SA: 'Senior Associate',
  Ex: 'Expert',
  EX: 'Expert',
  AS: 'Associate',
  JA: 'Junior Associate',
  PR: 'Principal',
};

export const SENIORITY_SORT_ORDER: Record<string, number> = {
  'Junior Associate': 0,
  Associate: 1,
  'Senior Associate': 2,
  Expert: 3,
  Principal: 4,
};

export function createBonusConfigColumns(
  billableCellTpl: TemplateRef<{ $implicit: BonusConfigEntry }>,
  nonBillableCellTpl: TemplateRef<{ $implicit: BonusConfigEntry }>,
  internalCellTpl: TemplateRef<{ $implicit: BonusConfigEntry }>,
): TableColumn<BonusConfigEntry>[] {
  return [
    { kind: 'text', header: 'Position', cell: (e) => e.name, colWidth: 'w-1/4' },
    {
      kind: 'template',
      header: 'Client Billable',
      templateRef: billableCellTpl,
      colWidth: 'w-1/4',
    },
    {
      kind: 'template',
      header: 'Client Non-Billable',
      templateRef: nonBillableCellTpl,
      colWidth: 'w-1/4',
    },
    {
      kind: 'template',
      header: 'Internal Approved',
      templateRef: internalCellTpl,
      colWidth: 'w-1/4',
    },
  ];
}
