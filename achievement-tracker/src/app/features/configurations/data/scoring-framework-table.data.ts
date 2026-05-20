import { TableColumn, TableStatusConfig } from '@shared/types/table.types';
import { ScoringFramework } from '@configurations/types/scoring-framework.types';

export const SCORING_FRAMEWORK_COLUMNS: TableColumn<ScoringFramework>[] = [
  { header: 'Scoring Framework', cell: (f) => f.name },
  { header: 'Created At', cell: (f) => f.createdAt },
  { header: 'Created By', cell: (f) => f.createdBy },
];

export const SCORING_FRAMEWORK_STATUS_CONFIG: TableStatusConfig<ScoringFramework> = {
  value: (f) => f.status,
  activeValue: 'Active',
  activeClasses: 'border-green-200 bg-green-50 text-green-800',
  inactiveClasses: 'border-brandDarkBlue-100 bg-brandGray-50 text-brandDarkBlue-800',
};
