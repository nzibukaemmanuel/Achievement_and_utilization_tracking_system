import type { TemplateRef } from '@angular/core';
import type { TableColumn } from '@core/types/table.types';
import type { BonusConfigEntry } from '@core/types/bonus-configuration.types';

export const BONUS_CONFIG_PAGE_SIZE = 10;

export const COUNTRY_CURRENCY: Record<string, string> = {
  GHANA: 'GHS',
  RWANDA: 'RF',
};

export const COUNTRY_DISPLAY_NAME: Record<string, string> = {
  GHANA: 'GHANA',
  RWANDA: 'RWANDA',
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
