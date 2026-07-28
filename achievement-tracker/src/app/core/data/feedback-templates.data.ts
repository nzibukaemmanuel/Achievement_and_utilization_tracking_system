import { FilterOption } from '@core/types/filter-option.types';
import { FormTemplate, QuestionType } from '@core/types/form-template.types';
import { TableColumn, TableStatusConfig } from '@core/types/table.types';
import { formatDateLong } from '@helpers/date.utils';

export const QUESTION_TYPE_OPTIONS: FilterOption[] = [
  { value: 'SHORT_TEXT', label: 'Short Text' },
  { value: 'LONG_TEXT', label: 'Long Text' },
  { value: 'DROPDOWN', label: 'Dropdown' },
  { value: 'SINGLE_CHOICE', label: 'Single Choice' },
  { value: 'MATRIX', label: 'Matrix' },
  { value: 'NPS', label: 'NPS (0-10 score)' },
];

export function questionTypeLabel(type: QuestionType): string {
  return QUESTION_TYPE_OPTIONS.find((option) => option.value === type)?.label ?? type;
}

export const FEEDBACK_TEMPLATE_STATUS_OPTIONS: FilterOption[] = [
  { value: '', label: 'All' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PUBLISHED', label: 'Published' },
];

export const FEEDBACK_TEMPLATE_COLUMNS: TableColumn<FormTemplate>[] = [
  { header: 'Title', cell: (t) => t.title },
  { header: 'Version', cell: (t) => `v${t.version}` },
  {
    kind: 'badge',
    header: 'Active',
    cell: (t) => ({
      label: t.isActive ? 'Active' : 'Inactive',
      classes: t.isActive
        ? 'border-green-200 bg-green-50 text-green-800'
        : 'border-brandDarkBlue-100 bg-brandGray-50 text-brandDarkBlue-800',
    }),
  },
  { header: 'Created By', cell: (t) => t.createdBy },
  { header: 'Created At', cell: (t) => formatDateLong(t.createdAt) },
];

export const FEEDBACK_TEMPLATE_STATUS_CONFIG: TableStatusConfig<FormTemplate> = {
  value: (t) => t.status,
  activeValue: 'PUBLISHED',
  activeClasses: 'border-green-200 bg-green-50 text-green-800',
  inactiveClasses: 'border-brandDarkBlue-100 bg-brandGray-50 text-brandDarkBlue-800',
};
