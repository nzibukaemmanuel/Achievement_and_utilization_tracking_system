import type { AuditAction, AuditEntityType } from '@core/types/audit-log.types';
import type { FilterOption } from '@core/types/filter-option.types';
import { UserRole } from '@core/enums/user-role.enum';

export const ACTION_LABELS: Record<AuditAction, string> = {
  CREATE: 'Create',
  UPDATE: 'Update',
  DELETE: 'Delete',
  APPROVE: 'Approve',
  COMPUTE: 'Compute',
  INGEST: 'Ingest',
  REVERT: 'Revert',
  ACCESS: 'Access',
  NOTIFY: 'Notify',
};

export const ACTION_BADGE_STYLES: Record<AuditAction, string> = {
  CREATE: 'rounded-md text-sm bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
  UPDATE: 'rounded-md text-sm bg-lightBlue-50 border-lightBlue-100 text-lightBlue-800',
  DELETE: 'rounded-md text-sm bg-brandError-50 border-brandError-100 text-brandError-800',
  APPROVE: 'rounded-md text-sm bg-violet-50 border-violet-100 text-violet-800',
  COMPUTE: 'rounded-md text-sm bg-indigo-50 border-indigo-100 text-indigo-800',
  INGEST: 'rounded-md text-sm bg-brandWarning-50 border-brandWarning-100 text-brandWarning-800',
  REVERT: 'rounded-md text-sm bg-brandGray-50 border-brandGray-100 text-brandGray-800',
  ACCESS: 'rounded-md text-sm bg-teal-50 border-teal-100 text-teal-800',
  NOTIFY: 'rounded-md text-sm bg-pink-50 border-pink-100 text-pink-800',
};

export const ENTITY_TYPE_LABELS: Record<AuditEntityType, string> = {
  RESOURCE_SYNC: 'Resource Sync',
  CLOCKIT_SYNC: 'ClockIt Sync',
  SONAR_SYNC: 'Sonar Sync',
  OPERATIONAL_STABILITY_SYNC: 'Operational Stability Sync',
  ARM_SERVICE_SYNC: 'ARM Service Sync',
  SONAR_PROJECT: 'Sonar Project',
  PI_PERIOD: 'PI Period',
  PI_OBJECTIVE: 'PI Objective',
  PROJECT_METRIC_SCORE: 'Project Metric Score',
  PROJECT_TARGET_ACHIEVEMENT: 'Project Target Achievement',
  PERFORMANCE_METRIC: 'Performance Metric',
  METRIC_CONFIGURATION: 'Metric Configuration',
  SCORING_FRAMEWORK: 'Scoring Framework',
  PROJECT_SCORING_FRAMEWORK_ASSIGNMENT: 'Project Scoring Framework Assignment',
  BATCH_IMPORT_RECORD: 'Batch Import Record',
  PROJECT: 'Project',
  USER: 'User',
  SENIORITY_LEVEL: 'Seniority Level',
  MONTHLY_WORKFORCE_SUMMARY: 'Monthly Workforce Summary',
  EARNED_BONUS: 'Earned Bonus',
  MONTHLY_EARNED_BONUS: 'Monthly Earned Bonus',
  BONUS_PERIOD: 'Bonus Period',
  CAP_OVERRIDE: 'Cap Override',
  INDIVIDUAL_MONTHLY_SCORE: 'Individual Monthly Score',
  BONUS_EMAIL: 'Bonus Email',
  MAX_SALARY: 'Max Salary',
};

export const ACTION_OPTIONS: FilterOption[] = [
  { value: '', label: 'All Actions' },
  { value: 'CREATE', label: 'Create' },
  { value: 'UPDATE', label: 'Update' },
  { value: 'DELETE', label: 'Delete' },
  { value: 'APPROVE', label: 'Approve' },
  { value: 'COMPUTE', label: 'Compute' },
  { value: 'INGEST', label: 'Ingest' },
  { value: 'REVERT', label: 'Revert' },
  { value: 'ACCESS', label: 'Access' },
  { value: 'NOTIFY', label: 'Notify' },
];

export const ENTITY_TYPE_OPTIONS: FilterOption[] = [
  { value: '', label: 'All Entities' },
  ...Object.entries(ENTITY_TYPE_LABELS).map(([value, label]) => ({ value, label })),
];

const ROLE_ENTITY_TYPES: Partial<Record<UserRole, AuditEntityType[]>> = {
  [UserRole.DeliveryCoach]: [
    'OPERATIONAL_STABILITY_SYNC',
    'ARM_SERVICE_SYNC',
    'PERFORMANCE_METRIC',
    'METRIC_CONFIGURATION',
    'SCORING_FRAMEWORK',
    'PI_PERIOD',
    'PI_OBJECTIVE',
    'PROJECT_METRIC_SCORE',
    'PROJECT_TARGET_ACHIEVEMENT',
    'PROJECT',
    'SONAR_PROJECT',
    'BATCH_IMPORT_RECORD',
  ],
  [UserRole.Finance]: ['MAX_SALARY', 'BONUS_PERIOD', 'BONUS_EMAIL'],
  [UserRole.StaffingTeam]: [
    'RESOURCE_SYNC',
    'CLOCKIT_SYNC',
    'PROJECT',
    'USER',
    'SENIORITY_LEVEL',
    'MONTHLY_WORKFORCE_SUMMARY',
    'EARNED_BONUS',
    'MONTHLY_EARNED_BONUS',
    'BONUS_PERIOD',
    'CAP_OVERRIDE',
    'INDIVIDUAL_MONTHLY_SCORE',
    'BONUS_EMAIL',
  ],
};

export const DIFF_VALUE_LONG_CHAR_THRESHOLD = 60;

export function getEntityTypeOptions(role: string): FilterOption[] {
  const allowed = ROLE_ENTITY_TYPES[role as UserRole];
  if (!allowed) {
    return ENTITY_TYPE_OPTIONS;
  }
  return [
    { value: '', label: 'All Entities' },
    ...allowed.map((t) => ({ value: t, label: ENTITY_TYPE_LABELS[t] })),
  ];
}
