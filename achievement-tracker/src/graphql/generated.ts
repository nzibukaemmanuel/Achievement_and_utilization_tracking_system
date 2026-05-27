/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> =
  | T
  | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
import { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string };
  String: { input: string; output: string };
  Boolean: { input: boolean; output: boolean };
  Int: { input: number; output: number };
  Float: { input: number; output: number };
};

export type AssignProjectsToPiPeriodInput = {
  piPeriodId: Scalars['ID']['input'];
  projectIds: Array<Scalars['ID']['input']>;
};

export type Assignment = {
  __typename?: 'Assignment';
  billabilityStatus?: Maybe<Scalars['String']['output']>;
  capacity: Scalars['Float']['output'];
  createdAt?: Maybe<Scalars['String']['output']>;
  createdBy?: Maybe<User>;
  employee: Employee;
  endDate?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  project: Project;
  startDate?: Maybe<Scalars['String']['output']>;
  status: Scalars['String']['output'];
  updatedAt?: Maybe<Scalars['String']['output']>;
};

export type AssignmentPage = {
  __typename?: 'AssignmentPage';
  content: Array<Assignment>;
  meta: PageMeta;
};

export type AssignmentPageInput = {
  employeeId?: InputMaybe<Scalars['ID']['input']>;
  endDate?: InputMaybe<Scalars['String']['input']>;
  filter?: InputMaybe<Filter>;
  page?: InputMaybe<PageInput>;
  startDate?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Scalars['String']['input']>;
};

export enum AuditAction {
  Approve = 'APPROVE',
  Compute = 'COMPUTE',
  Create = 'CREATE',
  Delete = 'DELETE',
  Ingest = 'INGEST',
  Revert = 'REVERT',
  Update = 'UPDATE',
}

export type AuditLogEntry = {
  __typename?: 'AuditLogEntry';
  action: AuditAction;
  actor?: Maybe<User>;
  afterState?: Maybe<Scalars['String']['output']>;
  beforeState?: Maybe<Scalars['String']['output']>;
  entityId: Scalars['ID']['output'];
  entityType: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  performedAt?: Maybe<Scalars['String']['output']>;
  stateDiff?: Maybe<Scalars['String']['output']>;
};

export type AuditLogPage = {
  __typename?: 'AuditLogPage';
  content: Array<AuditLogEntry>;
  meta: PageMeta;
};

export type AuthenticatedUser = {
  __typename?: 'AuthenticatedUser';
  email: Scalars['String']['output'];
  fullName: Scalars['String']['output'];
  role: Scalars['String']['output'];
};

export enum BonusEligibility {
  Client = 'CLIENT',
  ClientNonBillable = 'CLIENT_NON_BILLABLE',
  InternalApproved = 'INTERNAL_APPROVED',
}

export type ClockitEntry = {
  __typename?: 'ClockitEntry';
  createdAt?: Maybe<Scalars['String']['output']>;
  employee: Employee;
  id: Scalars['ID']['output'];
  periodMonth: Scalars['Int']['output'];
  periodYear: Scalars['Int']['output'];
  project: Project;
  source: EntrySource;
  updatedAt?: Maybe<Scalars['String']['output']>;
};

export type ClockitPage = {
  __typename?: 'ClockitPage';
  content: Array<ClockitEntry>;
  meta: PageMeta;
};

export type ClockitPageInput = {
  employeeId?: InputMaybe<Scalars['ID']['input']>;
  month?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<PageInput>;
  projectId?: InputMaybe<Scalars['ID']['input']>;
  year?: InputMaybe<Scalars['Int']['input']>;
};

export type ClockitSyncResult = {
  __typename?: 'ClockitSyncResult';
  message: Scalars['String']['output'];
};

export type CreatePerformanceMetricInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
};

export type CreatePiPeriodInput = {
  endDate: Scalars['String']['input'];
  frameworkId: Scalars['Int']['input'];
  startDate: Scalars['String']['input'];
};

export type CreateScoringFrameworkInput = {
  metrics: Array<MetricWeightInput>;
  name: Scalars['String']['input'];
};

export type Employee = {
  __typename?: 'Employee';
  createdAt?: Maybe<Scalars['String']['output']>;
  email: Scalars['String']['output'];
  externalId?: Maybe<Scalars['Int']['output']>;
  fullName: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  isActive: Scalars['Boolean']['output'];
  seniorityLevel?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['String']['output']>;
};

export type EmployeePage = {
  __typename?: 'EmployeePage';
  content: Array<Employee>;
  meta: PageMeta;
};

export type EmployeePageInput = {
  page?: InputMaybe<PageInput>;
  role?: InputMaybe<Scalars['String']['input']>;
  seniorityLevel?: InputMaybe<Scalars['String']['input']>;
};

export enum EntrySource {
  Clockit = 'CLOCKIT',
  Import = 'IMPORT',
  Manual = 'MANUAL',
}

export type Filter = {
  metricId?: InputMaybe<Scalars['ID']['input']>;
  periodId?: InputMaybe<Scalars['ID']['input']>;
  projectId?: InputMaybe<Scalars['ID']['input']>;
};

export type GenericResponse = {
  __typename?: 'GenericResponse';
  message: Scalars['String']['output'];
};

export type MetricColumn = {
  __typename?: 'MetricColumn';
  metricId: Scalars['ID']['output'];
  metricName: Scalars['String']['output'];
};

export type MetricConfiguration = {
  __typename?: 'MetricConfiguration';
  createdAt?: Maybe<Scalars['String']['output']>;
  createdBy: Employee;
  id: Scalars['ID']['output'];
  metric: PerformanceMetric;
  updatedAt?: Maybe<Scalars['String']['output']>;
  updatedBy?: Maybe<Employee>;
  weight: Scalars['Float']['output'];
};

export type MetricConfigurationPage = {
  __typename?: 'MetricConfigurationPage';
  content: Array<MetricConfiguration>;
  meta: PageMeta;
};

export type MetricScore = {
  __typename?: 'MetricScore';
  achievedScore?: Maybe<Scalars['Float']['output']>;
  metricId: Scalars['ID']['output'];
};

export type MetricScoreInput = {
  achievedScore: Scalars['Float']['input'];
  metricId: Scalars['ID']['input'];
};

export type MetricWeightInput = {
  metricId: Scalars['ID']['input'];
  weight: Scalars['Float']['input'];
};

export type Mutation = {
  __typename?: 'Mutation';
  activateScoringFramework: ScoringFramework;
  addPiObjectiveScore: ProjectPiObjective;
  assignMetricConfigToFramework: ScoringFramework;
  assignProjectsToPiPeriod: PiPeriod;
  calculatePeriodPiObjectiveMetricScores: Array<ProjectMetricScore>;
  calculateProjectPiObjectiveMetricScore?: Maybe<ProjectMetricScore>;
  createNewPiPeriod: PiPeriod;
  createPerformanceMetric: PerformanceMetric;
  createScoringFramework: ScoringFramework;
  deactivatePerformanceMetric: PerformanceMetric;
  deleteMetricConfiguration: Scalars['Boolean']['output'];
  deletePiObjectiveScore: GenericResponse;
  deletePiPeriod: GenericResponse;
  deleteScoringFramework: GenericResponse;
  finalizeAllProjectScores: Array<ProjectTargetAchievement>;
  finalizePiPeriod: PiPeriod;
  finalizeProjectScores: ProjectTargetAchievement;
  removeUserRole: User;
  submitBatchProjectMetricScores: Array<ProjectMetricScore>;
  submitBatchProjectPiObjectiveScores: Array<ProjectPiObjective>;
  submitProjectMetricScores: Array<ProjectMetricScore>;
  submitProjectPiObjectiveScores: Array<ProjectPiObjective>;
  syncClockitEntries: ClockitSyncResult;
  syncResources: SyncResult;
  unassignMetricConfigFromFramework: ScoringFramework;
  unassignProjectsFromPiPeriod: PiPeriod;
  updateMetricConfiguration: MetricConfiguration;
  updatePerformanceMetric: PerformanceMetric;
  updatePiObjectiveScore: GenericResponse;
  updatePiPeriod: PiPeriod;
  updateProjectBonusEligibility: Project;
  updateScoringFramework: ScoringFramework;
  updateUserRole: User;
};

export type MutationActivateScoringFrameworkArgs = {
  id: Scalars['ID']['input'];
};

export type MutationAddPiObjectiveScoreArgs = {
  input: ObjectiveSubmitInput;
  projectId: Scalars['ID']['input'];
};

export type MutationAssignMetricConfigToFrameworkArgs = {
  configId: Scalars['ID']['input'];
  frameworkId: Scalars['ID']['input'];
};

export type MutationAssignProjectsToPiPeriodArgs = {
  input: AssignProjectsToPiPeriodInput;
};

export type MutationCalculatePeriodPiObjectiveMetricScoresArgs = {
  periodId: Scalars['ID']['input'];
};

export type MutationCalculateProjectPiObjectiveMetricScoreArgs = {
  projectId: Scalars['ID']['input'];
};

export type MutationCreateNewPiPeriodArgs = {
  input?: InputMaybe<CreatePiPeriodInput>;
};

export type MutationCreatePerformanceMetricArgs = {
  input: CreatePerformanceMetricInput;
};

export type MutationCreateScoringFrameworkArgs = {
  input: CreateScoringFrameworkInput;
};

export type MutationDeactivatePerformanceMetricArgs = {
  id: Scalars['ID']['input'];
};

export type MutationDeleteMetricConfigurationArgs = {
  id: Scalars['ID']['input'];
};

export type MutationDeletePiObjectiveScoreArgs = {
  id: Scalars['ID']['input'];
};

export type MutationDeletePiPeriodArgs = {
  id?: InputMaybe<Scalars['Int']['input']>;
};

export type MutationDeleteScoringFrameworkArgs = {
  id: Scalars['ID']['input'];
};

export type MutationFinalizeAllProjectScoresArgs = {
  piPeriodId: Scalars['ID']['input'];
};

export type MutationFinalizePiPeriodArgs = {
  id: Scalars['ID']['input'];
};

export type MutationFinalizeProjectScoresArgs = {
  piPeriodId: Scalars['ID']['input'];
  projectId: Scalars['ID']['input'];
};

export type MutationRemoveUserRoleArgs = {
  id: Scalars['ID']['input'];
};

export type MutationSubmitBatchProjectMetricScoresArgs = {
  inputs: Array<SubmitProjectScoresInput>;
  periodId: Scalars['ID']['input'];
};

export type MutationSubmitBatchProjectPiObjectiveScoresArgs = {
  inputs: Array<SubmitProjectPiObjectivesInput>;
};

export type MutationSubmitProjectMetricScoresArgs = {
  input: SubmitProjectScoresInput;
  periodId: Scalars['ID']['input'];
};

export type MutationSubmitProjectPiObjectiveScoresArgs = {
  input: SubmitProjectPiObjectivesInput;
};

export type MutationSyncClockitEntriesArgs = {
  piPeriodId: Scalars['ID']['input'];
};

export type MutationUnassignMetricConfigFromFrameworkArgs = {
  configId: Scalars['ID']['input'];
  frameworkId: Scalars['ID']['input'];
};

export type MutationUnassignProjectsFromPiPeriodArgs = {
  input: AssignProjectsToPiPeriodInput;
};

export type MutationUpdateMetricConfigurationArgs = {
  id: Scalars['ID']['input'];
  input: UpdateMetricConfigurationInput;
};

export type MutationUpdatePerformanceMetricArgs = {
  id: Scalars['ID']['input'];
  input: UpdatePerformanceMetricInput;
};

export type MutationUpdatePiObjectiveScoreArgs = {
  id: Scalars['ID']['input'];
  input: ObjectiveSubmitInput;
};

export type MutationUpdatePiPeriodArgs = {
  id?: InputMaybe<Scalars['Int']['input']>;
  input?: InputMaybe<UpdatePiPeriodInput>;
};

export type MutationUpdateProjectBonusEligibilityArgs = {
  bonusEligibility: BonusEligibility;
  id: Scalars['ID']['input'];
};

export type MutationUpdateScoringFrameworkArgs = {
  id: Scalars['ID']['input'];
  input: UpdateScoringFrameworkInput;
};

export type MutationUpdateUserRoleArgs = {
  id: Scalars['ID']['input'];
  role: UserRole;
};

export type ObjectiveSubmitInput = {
  achievementScore: Scalars['Float']['input'];
  businessValue: Scalars['Float']['input'];
};

export type PiObjectivesPage = {
  __typename?: 'PIObjectivesPage';
  content: Array<ProjectPiObjective>;
  meta: PageMeta;
};

export type PiObjectivesPageInput = {
  filter?: InputMaybe<Filter>;
  page?: InputMaybe<PageInput>;
};

export type PageInput = {
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
  sortDirection?: InputMaybe<Scalars['String']['input']>;
};

export type PageMeta = {
  __typename?: 'PageMeta';
  currentPage: Scalars['Int']['output'];
  isFirst: Scalars['Boolean']['output'];
  isLast: Scalars['Boolean']['output'];
  length: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  totalElements: Scalars['Int']['output'];
  totalPages: Scalars['Int']['output'];
};

export type PerformanceMetric = {
  __typename?: 'PerformanceMetric';
  createdAt?: Maybe<Scalars['String']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  isActive: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  updatedAt?: Maybe<Scalars['String']['output']>;
};

export type PerformanceMetricPage = {
  __typename?: 'PerformanceMetricPage';
  content: Array<PerformanceMetric>;
  meta: PageMeta;
};

export type PiDetails = {
  __typename?: 'PiDetails';
  code: Scalars['String']['output'];
  createdAt?: Maybe<Scalars['String']['output']>;
  createdBy: User;
  endDate: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  scoringFramework?: Maybe<ScoringFrameworkDetails>;
  startDate: Scalars['String']['output'];
  status: PiStatus;
  totalProjects: Scalars['Int']['output'];
};

export type PiPageInput = {
  name?: InputMaybe<Scalars['String']['input']>;
  page?: InputMaybe<PageInput>;
  status?: InputMaybe<PiStatus>;
};

export type PiPeriod = {
  __typename?: 'PiPeriod';
  code: Scalars['String']['output'];
  createdAt?: Maybe<Scalars['String']['output']>;
  createdBy: User;
  endDate: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  projects: Array<Project>;
  scoringFramework?: Maybe<ScoringFramework>;
  startDate: Scalars['String']['output'];
  status: PiStatus;
  updatedAt?: Maybe<Scalars['String']['output']>;
};

export type PiPeriodPage = {
  __typename?: 'PiPeriodPage';
  content: Array<PiPeriod>;
  meta: PageMeta;
};

export enum PiStatus {
  Active = 'ACTIVE',
  Completed = 'COMPLETED',
  Finalized = 'FINALIZED',
  Upcoming = 'UPCOMING',
}

export type Project = {
  __typename?: 'Project';
  bonusEligibility?: Maybe<Scalars['String']['output']>;
  clientName?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['String']['output']>;
  externalId?: Maybe<Scalars['Int']['output']>;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  status?: Maybe<Scalars['String']['output']>;
  type?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['String']['output']>;
};

export type ProjectMetricScore = {
  __typename?: 'ProjectMetricScore';
  achievedScore: Scalars['Float']['output'];
  createdAt?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  metric: PerformanceMetric;
  metricConfig: MetricConfiguration;
  piPeriod: PiPeriod;
  project: Project;
  submittedAt: Scalars['String']['output'];
  submittedBy: Employee;
  updatedAt?: Maybe<Scalars['String']['output']>;
};

export type ProjectMetricScorePage = {
  __typename?: 'ProjectMetricScorePage';
  content: Array<ProjectMetricScore>;
  meta: PageMeta;
};

export type ProjectMetricScorePageInput = {
  filter?: InputMaybe<Filter>;
  page?: InputMaybe<PageInput>;
  submittedByEmail?: InputMaybe<Scalars['String']['input']>;
};

export type ProjectPage = {
  __typename?: 'ProjectPage';
  content: Array<Project>;
  meta: PageMeta;
};

export type ProjectPageInput = {
  bonusEligibility?: InputMaybe<Scalars['String']['input']>;
  filter?: InputMaybe<Filter>;
  page?: InputMaybe<PageInput>;
  status?: InputMaybe<Scalars['String']['input']>;
  type?: InputMaybe<Scalars['String']['input']>;
};

export type ProjectPiObjective = {
  __typename?: 'ProjectPiObjective';
  achievementScore: Scalars['Float']['output'];
  businessValue: Scalars['Float']['output'];
  createdAt?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  piPeriod: PiPeriod;
  project: Project;
  updatedAt?: Maybe<Scalars['String']['output']>;
};

export type ProjectScoreWithTargetAchievement = {
  __typename?: 'ProjectScoreWithTargetAchievement';
  metricScores: Array<MetricScore>;
  project: Project;
  targetAchievement?: Maybe<Scalars['Float']['output']>;
};

export type ProjectScoresWithTargetAchievementResponse = {
  __typename?: 'ProjectScoresWithTargetAchievementResponse';
  metricColumns: Array<Scalars['String']['output']>;
  piPeriod: PiPeriod;
  projectScores: Array<ProjectScoreWithTargetAchievement>;
};

export type ProjectTargetAchievement = {
  __typename?: 'ProjectTargetAchievement';
  computedAt: Scalars['String']['output'];
  createdAt?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  isFinalized: Scalars['Boolean']['output'];
  piPeriod: PiPeriod;
  project: Project;
  taScore: Scalars['Float']['output'];
  updatedAt?: Maybe<Scalars['String']['output']>;
};

export type Query = {
  __typename?: 'Query';
  allPerformanceMetrics: PerformanceMetricPage;
  assignment?: Maybe<Assignment>;
  assignments: AssignmentPage;
  auditLog: AuditLogPage;
  auditLogs: AuditLogPage;
  clockitEntries: ClockitPage;
  employee?: Maybe<Employee>;
  employees: EmployeePage;
  getCurrentUser: UserDto;
  getProjectScoresWithTargetAchievement: ProjectScoresWithTargetAchievementResponse;
  metricConfiguration?: Maybe<MetricConfiguration>;
  metricConfigurations: MetricConfigurationPage;
  performanceMetric?: Maybe<PerformanceMetric>;
  performanceMetrics: PerformanceMetricPage;
  piPeriod?: Maybe<PiDetails>;
  piPeriods: PiPeriodPage;
  project?: Maybe<Project>;
  projectMetricScores: ProjectMetricScorePage;
  projectPiObjectives: PiObjectivesPage;
  projects: ProjectPage;
  scoringFramework: ScoringFramework;
  scoringFrameworks: ScoringFrameworkPage;
  user: User;
  users: UserPage;
};

export type QueryAllPerformanceMetricsArgs = {
  input?: InputMaybe<PageInput>;
};

export type QueryAssignmentArgs = {
  id: Scalars['ID']['input'];
};

export type QueryAssignmentsArgs = {
  input?: InputMaybe<AssignmentPageInput>;
};

export type QueryAuditLogArgs = {
  entityId?: InputMaybe<Scalars['ID']['input']>;
  entityType: Scalars['String']['input'];
  input?: InputMaybe<PageInput>;
};

export type QueryAuditLogsArgs = {
  input?: InputMaybe<PageInput>;
};

export type QueryClockitEntriesArgs = {
  input?: InputMaybe<ClockitPageInput>;
};

export type QueryEmployeeArgs = {
  id: Scalars['ID']['input'];
};

export type QueryEmployeesArgs = {
  input?: InputMaybe<EmployeePageInput>;
};

export type QueryGetProjectScoresWithTargetAchievementArgs = {
  piPeriodId: Scalars['ID']['input'];
};

export type QueryMetricConfigurationArgs = {
  id: Scalars['ID']['input'];
};

export type QueryMetricConfigurationsArgs = {
  input?: InputMaybe<PageInput>;
};

export type QueryPerformanceMetricArgs = {
  id: Scalars['ID']['input'];
};

export type QueryPerformanceMetricsArgs = {
  input?: InputMaybe<PageInput>;
};

export type QueryPiPeriodArgs = {
  id: Scalars['ID']['input'];
};

export type QueryPiPeriodsArgs = {
  input?: InputMaybe<PiPageInput>;
};

export type QueryProjectArgs = {
  id: Scalars['ID']['input'];
};

export type QueryProjectMetricScoresArgs = {
  input?: InputMaybe<ProjectMetricScorePageInput>;
};

export type QueryProjectPiObjectivesArgs = {
  input?: InputMaybe<PiObjectivesPageInput>;
};

export type QueryProjectsArgs = {
  input?: InputMaybe<ProjectPageInput>;
};

export type QueryScoringFrameworkArgs = {
  id: Scalars['ID']['input'];
};

export type QueryScoringFrameworksArgs = {
  input?: InputMaybe<PageInput>;
};

export type QueryUserArgs = {
  id: Scalars['ID']['input'];
};

export type QueryUsersArgs = {
  input?: InputMaybe<PageInput>;
};

export type ScoringFramework = {
  __typename?: 'ScoringFramework';
  createdAt?: Maybe<Scalars['String']['output']>;
  createdBy: Employee;
  id: Scalars['ID']['output'];
  isActive: Scalars['Boolean']['output'];
  metricConfigurations: Array<MetricConfiguration>;
  name: Scalars['String']['output'];
  piPeriods: Array<PiPeriod>;
  updatedAt?: Maybe<Scalars['String']['output']>;
};

export type ScoringFrameworkDetails = {
  __typename?: 'ScoringFrameworkDetails';
  id: Scalars['ID']['output'];
  metricConfigurations: Array<MetricConfiguration>;
  name: Scalars['String']['output'];
  totalWeight: Scalars['Float']['output'];
};

export type ScoringFrameworkPage = {
  __typename?: 'ScoringFrameworkPage';
  content: Array<ScoringFramework>;
  meta: PageMeta;
};

export type SubmitProjectPiObjectivesInput = {
  objectives: Array<ObjectiveSubmitInput>;
  piPeriodId: Scalars['ID']['input'];
  projectId: Scalars['ID']['input'];
};

export type SubmitProjectScoresInput = {
  projectId: Scalars['ID']['input'];
  scores: Array<MetricScoreInput>;
};

export type SyncResult = {
  __typename?: 'SyncResult';
  assignmentsSynced: Scalars['Int']['output'];
  employeesSynced: Scalars['Int']['output'];
  errors: Array<Scalars['String']['output']>;
  projectsSynced: Scalars['Int']['output'];
};

export type UpdateMetricConfigurationInput = {
  weight?: InputMaybe<Scalars['Float']['input']>;
};

export type UpdatePerformanceMetricInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
};

export type UpdatePiPeriodInput = {
  endDate?: InputMaybe<Scalars['String']['input']>;
  frameworkId?: InputMaybe<Scalars['Int']['input']>;
  startDate?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<PiStatus>;
};

export type UpdateScoringFrameworkInput = {
  name?: InputMaybe<Scalars['String']['input']>;
};

export type User = {
  __typename?: 'User';
  createdAt?: Maybe<Scalars['String']['output']>;
  email: Scalars['String']['output'];
  externalId?: Maybe<Scalars['ID']['output']>;
  fullName: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  isActive: Scalars['Boolean']['output'];
  role: UserRole;
  roleAssignedAt: Scalars['String']['output'];
  roleAssignedBy?: Maybe<User>;
  updatedAt?: Maybe<Scalars['String']['output']>;
};

export type UserDto = {
  __typename?: 'UserDto';
  email: Scalars['String']['output'];
  fullName: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  role: Scalars['String']['output'];
};

export type UserPage = {
  __typename?: 'UserPage';
  content: Array<User>;
  meta: PageMeta;
};

export enum UserRole {
  Admin = 'ADMIN',
  DeliveryCoach = 'DELIVERY_COACH',
  Employee = 'EMPLOYEE',
  Finance = 'FINANCE',
  Hr = 'HR',
  StaffingTeam = 'STAFFING_TEAM',
}

export type GetCurrentUserQueryVariables = Exact<{ [key: string]: never }>;

export type GetCurrentUserQuery = {
  getCurrentUser: { id: string; email: string; fullName: string; role: string };
};

export const GetCurrentUserDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'GetCurrentUser' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'getCurrentUser' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'email' } },
                { kind: 'Field', name: { kind: 'Name', value: 'fullName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'role' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetCurrentUserQuery, GetCurrentUserQueryVariables>;
