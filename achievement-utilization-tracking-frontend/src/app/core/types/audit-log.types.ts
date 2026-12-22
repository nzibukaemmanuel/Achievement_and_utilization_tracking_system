import { GqlPage } from './gql-page.types';

export type AuditAction =
  | 'COMPUTE'
  | 'UPDATE'
  | 'APPROVE'
  | 'CREATE'
  | 'DELETE'
  | 'INGEST'
  | 'REVERT'
  | 'ACCESS'
  | 'NOTIFY';

export type AuditEntityType =
  | 'RESOURCE_SYNC'
  | 'CLOCKIT_SYNC'
  | 'SONAR_SYNC'
  | 'OPERATIONAL_STABILITY_SYNC'
  | 'ARM_SERVICE_SYNC'
  | 'SONAR_PROJECT'
  | 'PI_PERIOD'
  | 'PI_OBJECTIVE'
  | 'PROJECT_METRIC_SCORE'
  | 'PROJECT_TARGET_ACHIEVEMENT'
  | 'PERFORMANCE_METRIC'
  | 'METRIC_CONFIGURATION'
  | 'SCORING_FRAMEWORK'
  | 'PROJECT_SCORING_FRAMEWORK_ASSIGNMENT'
  | 'BATCH_IMPORT_RECORD'
  | 'PROJECT'
  | 'USER'
  | 'SENIORITY_LEVEL'
  | 'MONTHLY_WORKFORCE_SUMMARY'
  | 'EARNED_BONUS'
  | 'MONTHLY_EARNED_BONUS'
  | 'BONUS_PERIOD'
  | 'CAP_OVERRIDE'
  | 'INDIVIDUAL_MONTHLY_SCORE'
  | 'BONUS_EMAIL'
  | 'MAX_SALARY';

export type SyncEntityType =
  | 'RESOURCE_SYNC'
  | 'CLOCKIT_SYNC'
  | 'SONAR_SYNC'
  | 'OPERATIONAL_STABILITY_SYNC'
  | 'ARM_SERVICE_SYNC';

export type ResourceSyncAfterState = {
  employeeCount: number;
  projectCount: number;
  assignmentCount: number;
  errors: string[];
};

/** How the latest Clock-IT sync ended, as the backend records it in the audit entry's afterState. */
export type ClockItSyncStatus = 'SUCCESS' | 'FAILED';

export type ClockItSyncAfterState = {
  entryCount: number;
  from?: string;
  to?: string;
  /** Absent on entries written before the backend recorded the outcome. */
  status?: ClockItSyncStatus;
  /** A short, user-friendly message; only present when status is FAILED. */
  error?: string;
  /** Entries Clock-IT returned, how many were saved, and how many matched no resource. */
  received?: number;
  saved?: number;
  unmatched?: number;
};

export type SonarSyncAfterState = {
  projectCount: number;
};

export type SyncState = {
  lastResourceSyncDate: string | null;
  lastClockItSyncDate: string | null;
  lastSonarSyncDate: string | null;
  resourceSyncSummary: ResourceSyncAfterState | null;
  clockItSyncSummary: ClockItSyncAfterState | null;
  sonarSyncSummary: SonarSyncAfterState | null;
};

export type LastSyncEntry = {
  id: string;
  performedAt: string;
  afterState: string | null;
  stateDiff: string | null;
  actor: { id: string } | null;
};

export type GetLastSyncResponse = {
  lastSync: LastSyncEntry | null;
};

export type GetLastSyncVars = {
  entityType: SyncEntityType;
};

export type AuditActor = {
  id: string;
  fullName: string;
  email: string;
  role?: string | null;
};

export type AuditLogEntry = {
  id: string;
  actor: AuditActor | null;
  entityType: AuditEntityType;
  entityId: string;
  action: AuditAction;
  beforeState: string | null;
  afterState: string | null;
  stateDiff: string | null;
  performedAt: string;
};

export type StateDiffField = {
  before: unknown;
  after: unknown;
};

export type ParsedStateDiff = Record<string, StateDiffField>;

export type ParsedAuditLogEntry = Omit<
  AuditLogEntry,
  'beforeState' | 'afterState' | 'stateDiff'
> & {
  beforeState: Record<string, unknown> | null;
  afterState: Record<string, unknown> | null;
  stateDiff: ParsedStateDiff | null;
};

export type DiffField = {
  key: string;
  before: string[];
  after: string[];
  beforeLong: boolean;
  afterLong: boolean;
};

export type EnrichedAuditEntry = ParsedAuditLogEntry & {
  badgeClass: string;
  actionLabel: string;
  entityTypeLabel: string;
  initials: string;
  actorName: string;
  actorEmail: string;
  actorRoleLabel: string;
  formattedDate: string;
  diffFields: DiffField[];
  diffLabel: string;
  hasDiff: boolean;
};

// Query response types
export type GetAuditLogsResponse = {
  auditLogs: GqlPage<AuditLogEntry>;
};

export type PageInput = {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDirection?: string;
};

export type AuditLogFilter = {
  search?: string | null;
  action?: AuditAction | null;
  entityType?: AuditEntityType | null;
  from?: string | null;
  to?: string | null;
};

export type AuditLogPageInput = AuditLogFilter & {
  page?: PageInput;
};

export type GetAuditLogsVars = {
  input: AuditLogPageInput;
};
