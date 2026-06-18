import { cssVar } from '@helpers/css-var.utils';

export function getBarColors(): readonly string[] {
  return [
    cssVar('--color-brandDarkBlue'),
    cssVar('--color-brandDarkBlue-300'),
    cssVar('--color-brandOrange-300'),
    cssVar('--color-brandDarkBlue-100'),
    cssVar('--color-brandOrange-800'),
    cssVar('--color-brandGray-200'),
  ];
}

export function getPieColors(): readonly string[] {
  return [
    cssVar('--color-brandDarkBlue'),
    cssVar('--color-purple-600'),
    cssVar('--color-teal-400'),
  ];
}

export const BONUS_ELIGIBILITY_LABELS: Record<string, string> = {
  CLIENT: 'Client Billable',
  CLIENT_NON_BILLABLE: 'Client Non-Billable',
  INTERNAL_APPROVED: 'Internal Approved',
};

export const PIE_CHART_LABEL_ORDER: readonly string[] = [
  'Client Non-Billable',
  'Internal Approved',
  'Client Billable',
];
