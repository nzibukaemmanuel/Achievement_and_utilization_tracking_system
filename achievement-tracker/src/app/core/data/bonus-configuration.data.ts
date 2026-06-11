import type { TemplateRef } from '@angular/core';
import type { TableColumn } from '@core/types/table.types';
import type { BonusConfigEntry } from '@core/types/bonus-configuration.types';

export const BONUS_CONFIG_PAGE_SIZE = 10;

export function createBonusConfigColumns(
  billableCellTpl: TemplateRef<{ $implicit: BonusConfigEntry }>,
  nonBillableCellTpl: TemplateRef<{ $implicit: BonusConfigEntry }>,
  internalCellTpl: TemplateRef<{ $implicit: BonusConfigEntry }>,
): TableColumn<BonusConfigEntry>[] {
  return [
    { kind: 'text', header: 'Seniority Level', cell: (e) => e.name, colWidth: 'w-1/4' },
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
