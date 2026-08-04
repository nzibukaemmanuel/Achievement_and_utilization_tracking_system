import { TemplateRef } from '@angular/core';
import { Stakeholder } from '@core/types/stakeholder.types';
import { TableColumn } from '@core/types/table.types';

export function createStakeholderColumns(
  nameCellTemplate: TemplateRef<{ $implicit: Stakeholder }>,
): TableColumn<Stakeholder>[] {
  return [
    {
      kind: 'template',
      header: 'Name',
      templateRef: nameCellTemplate,
    },
  ];
}
