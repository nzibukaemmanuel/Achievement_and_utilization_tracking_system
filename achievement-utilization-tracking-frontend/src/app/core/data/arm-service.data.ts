import { formatDate } from '@angular/common';
import type { ArmService } from '@core/types/arm-service.types';
import type { TableColumn } from '@core/types/table.types';

export const ARM_SERVICE_COLUMNS: TableColumn<ArmService>[] = [
  { header: 'Service', cell: (s) => s.name, colWidth: 'w-2/5' },
  { header: 'Project', cell: (s) => s.projectName ?? '-', colWidth: 'w-2/5' },
  {
    header: 'Last synced',
    cell: (s) => (s.lastSyncedAt ? formatDate(s.lastSyncedAt, 'd MMM y', 'en-GB') : '-'),
    colWidth: 'w-1/5',
  },
];
