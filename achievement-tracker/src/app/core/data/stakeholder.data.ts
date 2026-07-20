import { Stakeholder } from '@core/types/stakeholder.types';
import { TableColumn } from '@core/types/table.types';

export const STAKEHOLDER_COLUMNS: TableColumn<Stakeholder>[] = [
  { header: 'Name', cell: (s) => s.name },
  { header: 'Email', cell: (s) => s.email },
  { header: 'Title', cell: (s) => s.title ?? '-' },
];
