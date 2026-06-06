import { GqlPage } from './gql-page.types';

export type AuditAction =
  | 'COMPUTE'
  | 'UPDATE'
  | 'APPROVE'
  | 'CREATE'
  | 'DELETE'
  | 'INGEST'
  | 'REVERT';

export type AuditEntityType =
  | 'RESOURCE_SYNC'
  | 'CLOCKIT_SYNC'
  | 'PI_PERIOD'
  | 'PI_OBJECTIVE'
  | 'PROJECT_METRIC_SCORE'
  | 'PROJECT_TARGET_ACHIEVEMENT'
  | 'PERFORMANCE_METRIC'
  | 'METRIC_CONFIGURATION'
  | 'SCORING_FRAMEWORK'
  | 'USER';

export type AuditActor = {
  id: string;
  fullName: string;
  email: string;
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
  before: string;
  after: string;
};

export type EnrichedAuditEntry = ParsedAuditLogEntry & {
  badgeClass: string;
  actionLabel: string;
  entityTypeLabel: string;
  initials: string;
  actorName: string;
  actorEmail: string;
  formattedDate: string;
  diffFields: DiffField[];
  diffLabel: string;
  hasDiff: boolean;
};

// Query response types
export type GetAuditLogsResponse = {
  auditLogs: GqlPage<AuditLogEntry>;
};

export type GetAuditLogsVars = {
  input?: {
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortDirection?: string;
  };
};

export type GetAuditLogByEntityResponse = {
  auditLog: GqlPage<AuditLogEntry>;
};

export type GetAuditLogByEntityVars = {
  entityType: string;
  entityId?: string | null;
  input?: {
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortDirection?: string;
  };
};
