import type { AuditAction, AuditEntityType } from '@core/types/audit-log.types';
import type { FilterOption } from '@core/types/filter-option.types';

export const AUDIT_LOG_LOAD_SIZE = 500;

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
  PI_PERIOD: 'PI Period',
  PI_OBJECTIVE: 'PI Objective',
  PROJECT_METRIC_SCORE: 'Project Metric Score',
  PROJECT_TARGET_ACHIEVEMENT: 'Project Target Achievement',
  PERFORMANCE_METRIC: 'Performance Metric',
  METRIC_CONFIGURATION: 'Metric Configuration',
  SCORING_FRAMEWORK: 'Scoring Framework',
  CAP_OVERRIDE: 'Cap Override',
  MAX_SALARY: 'Max Salary',
  USER: 'User',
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
