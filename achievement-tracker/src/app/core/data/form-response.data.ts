import { FormResponse } from '@core/types/form-response.types';
import { TableColumn } from '@core/types/table.types';
import { formatDateLong } from '@helpers/date.utils';

export const FORM_RESPONSE_COLUMNS: TableColumn<FormResponse>[] = [
  { header: 'Stakeholder', cell: (r) => r.stakeholderName },
  { header: 'Project', cell: (r) => r.projectName },
  { header: 'PI Period', cell: (r) => r.piPeriodCode },
  { header: 'Submitted At', cell: (r) => (r.createdAt ? formatDateLong(r.createdAt) : '—') },
];
