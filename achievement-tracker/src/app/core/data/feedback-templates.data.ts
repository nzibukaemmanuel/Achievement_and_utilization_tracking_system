import { FilterOption } from '@core/types/filter-option.types';
import { FormTemplate, QuestionType } from '@core/types/form-template.types';
import { TableColumn, TableStatusConfig } from '@core/types/table.types';
import { BadgeColor } from '@shared/ui-kit/badge/badge.component';
import { formatDateLong } from '@helpers/date.utils';

export const QUESTION_TYPE_OPTIONS: FilterOption[] = [
  { value: 'SHORT_TEXT', label: 'Short Text' },
  { value: 'LONG_TEXT', label: 'Long Text' },
  { value: 'DROPDOWN', label: 'Dropdown' },
  { value: 'SINGLE_CHOICE', label: 'Single Choice' },
  { value: 'MATRIX', label: 'Matrix' },
  { value: 'NPS', label: 'NPS' },
];

export function questionTypeLabel(type: QuestionType): string {
  return QUESTION_TYPE_OPTIONS.find((option) => option.value === type)?.label ?? type;
}

export const QUESTION_TYPE_BADGE_COLOR: Record<QuestionType, BadgeColor> = {
  SHORT_TEXT: 'green',
  LONG_TEXT: 'lightBlue',
  DROPDOWN: 'gray',
  SINGLE_CHOICE: 'purple',
  MATRIX: 'orange',
  NPS: 'red',
};

export const FEEDBACK_TEMPLATE_STATUS_OPTIONS: FilterOption[] = [
  { value: '', label: 'All' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PUBLISHED', label: 'Published' },
];

export const FEEDBACK_TEMPLATE_AVAILABILITY_OPTIONS: FilterOption[] = [
  { value: '', label: 'All' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
];

export const FEEDBACK_TEMPLATE_COLUMNS: TableColumn<FormTemplate>[] = [
  { header: 'Template Title', cell: (t) => t.title },
  { header: 'Version', cell: (t) => `v${t.version}` },
  {
    kind: 'badge',
    header: 'Availability',
    cell: (t) => ({
      label: t.isActive ? 'Active' : 'Inactive',
      classes: t.isActive
        ? 'inline-flex items-center rounded-md border px-3 py-0.5 font-inter text-sm font-medium border-green-200 bg-green-50 text-green-800'
        : 'inline-flex items-center rounded-md border px-3 py-0.5 font-inter text-sm font-medium border-brandDarkBlue-100 bg-brandGray-50 text-brandDarkBlue-800',
    }),
  },
  { header: 'Created By', cell: (t) => t.createdBy },
  { header: 'Created At', cell: (t) => formatDateLong(t.createdAt) },
];

export const SATISFACTION_QUESTION_NOTE =
  '(Your answer will be used as the overall satisfaction rating for the team in this PI period.)';

export const PUBLISH_TEMPLATE_CONFIRM_MESSAGE = `This will make the template available to send to stakeholders.
Afterward, questions can no longer be added, deleted or reconfigured.
Only labels, help text and question order stay editable`;

export const FEEDBACK_TEMPLATE_STATUS_CONFIG: TableStatusConfig<FormTemplate> = {
  value: (t) => (t.status === 'PUBLISHED' ? 'Published' : 'Draft'),
  activeValue: 'Published',
  activeClasses: 'border-green-200 bg-green-50 text-green-800',
  inactiveClasses: 'border-brandDarkBlue-100 bg-brandGray-50 text-brandDarkBlue-800',
};
