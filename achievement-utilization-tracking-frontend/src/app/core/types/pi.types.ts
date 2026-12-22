import { GqlPage, PageInput } from './gql-page.types';
import type { IconName } from '@shared/ui-kit/icon/icon.component';
import type { UploadedByUser } from './user.types';

export type PiMenuItemConfig = {
  label: string;
  icon: IconName;
  handler: () => void;
};

export type HeaderButtonConfig = {
  label: string;
  icon?: IconName;
  iconPosition?: 'left' | 'right';
  iconSize?: number;
  variant: 'outline' | 'filled';
  disabled: boolean;
  tooltip: string;
  showTooltip: boolean;
  isDropdownTrigger?: boolean;
  isSurveyDropdownTrigger?: boolean;
  click: () => void;
};

export type Metric = { id: string; name: string; weight: number };
export type ProjectScoreMetric = { id: string; name: string };

export type PiStatus = 'UPCOMING' | 'ONGOING' | 'COMPUTING' | 'COMPLETED';
export type ProjectScoresInput = {
  stakeholderSatisfaction: number;
  operationalStability: number;
  securityRating: number;
  sonarQube: number;
  aiUsage: number;
};

export type PiLoadParams = {
  name?: string;
  status?: string;
  page?: number;
};

export type Pi = {
  id: string;
  code: string;
  startDate: string;
  endDate: string | null;
  status: PiStatus;
  createdAt?: string;
  totalProjects?: number;
  createdBy?: {
    id: string;
    fullName: string;
    email: string;
  };
  scoringFrameworks?: PiFramework[];
};

/** A scoring framework in a PI's pool, as the backend's PiDetails returns it. */
export type PiFramework = {
  id: string;
  name: string;
  projectCount: number;
  isActive: boolean;
};

/** A framework's id and name, e.g. for lists of frameworks to pick from. */
export type PiFrameworkRef = { id: string; name: string };

export type CreatePiInput = {
  code: string;
  startDate: Date | null;
  endDate: Date | null;
  /** The frameworks in the PI's pool. */
  scoringFrameworkIds: string[];
};

export type ListPiPeriodsResponse = {
  piPeriods: GqlPage<Pi>;
};

export type GetPiPeriodResponse = {
  piPeriod: Pi;
};

export type GetJustEndedPiResponse = {
  justEndedPi: Pi;
};

export type GetPiPeriodVars = {
  id: string;
};

export type CreatePiPeriodResponse = {
  createNewPiPeriod: Pi;
};

export type UpdatePiPeriodResponse = {
  updatePiPeriod: Pi;
};

export type DeletePiPeriodResponse = {
  deletePiPeriod: { message: string };
};

export type ListPiPeriodsVars = {
  input: {
    name?: string | null;
    status?: string | null;
    page: PageInput;
  };
};

export type CreatePiPeriodVars = {
  input: {
    code: string;
    startDate: string;
    endDate: string;
    frameworkIds: string[];
  };
};

export type UpdatePiPeriodVars = {
  id: number;
  input: {
    code?: string;
    status?: PiStatus;
    startDate?: string;
    endDate?: string;
  };
};

export type AssignFrameworksToPiPeriodResponse = {
  assignFrameworksToPiPeriod: { id: string };
};

export type AssignFrameworksToPiPeriodVars = {
  input: { piPeriodId: number; frameworkIds: number[] };
};

export type RemoveFrameworkFromPiPeriodResponse = {
  removeFrameworkFromPiPeriod: { message: string };
};

export type RemoveFrameworkFromPiPeriodVars = {
  piPeriodId: string;
  frameworkId: string;
};

export type DeletePiPeriodVars = {
  id: number;
};

export type UnassignProjectsFromPiPeriodResponse = {
  unassignProjectsFromPiPeriod: {
    id: string;
    code: string;
  };
};

export type UnassignProjectsFromPiPeriodVars = {
  piPeriodId: string;
  projectIds: string[];
};

export type AssignProjectsToPiPeriodResponse = {
  assignProjectsToPiPeriod: {
    id: string;
    code: string;
  };
};

export type AssignProjectsToPiPeriodVars = {
  piPeriodId: string;
  projectIds: string[];
};

export type AssignFrameworkToProjectsResponse = {
  assignFrameworkToProjects: { message: string };
};

export type AssignFrameworkToProjectsVars = {
  input: { scoringFrameworkId: number; piPeriodId: number; projectIds: number[]; force?: boolean };
};

export type ProjectMetricScoreInput = {
  metricId: string;
  achievedScore: number;
};

export type SubmitProjectMetricScoresResponse = {
  submitProjectMetricScores: Array<{
    id: string;
    achievedScore: number;
    submittedAt: string;
    metric: { id: string; name: string };
    project: { id: string; name: string };
    piPeriod: { id: string };
  }>;
};

export type SubmitProjectMetricScoresVars = {
  periodId: string;
  input: {
    projectId: string;
    scores: ProjectMetricScoreInput[];
  };
};

export type PiObjectiveInput = {
  objective: string;
  businessValueRank: number;
  achievementScore: number;
  businessValue?: string;
  description?: string;
};

export type SubmitProjectPiObjectiveScoresVars = {
  input: {
    projectId: string;
    piPeriodId: string;
    objectives: PiObjectiveInput[];
  };
};

export type SubmitProjectPiObjectiveScoresResponse = {
  submitProjectPiObjectiveScores: Array<{
    id: string;
    objective: string;
    businessValueRank: number;
    achievementScore: number;
    businessValue?: string;
    description?: string;
    project: { id: string; name: string };
    piPeriod: { id: string };
    createdAt: string;
    updatedAt: string;
  }>;
};

export type ProjectTargetAchievement = {
  id: string;
  taScore: number;
  computedAt: string;
  project: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
};

export type FinalizeProjectScoresResponse = {
  computeTargetAchievement: ProjectTargetAchievement;
};

export type FinalizeProjectScoresVars = {
  projectId: string;
  piPeriodId: string;
};

export type FinalizeAllProjectScoresResponse = {
  computePiTargetAchievement: ProjectTargetAchievement[];
};

export type FinalizeAllProjectScoresVars = {
  piPeriodId: string;
};

export type ProjectFeedbackScore = {
  id: string;
  score: number | null;
  computedAt: string;
  project: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
};

export type ComputeProjectFeedbackScoresResponse = {
  computeProjectFeedbackScores: ProjectFeedbackScore[];
};

export type ComputeProjectFeedbackScoresVars = {
  piPeriodId: string;
};

export type FinalizePiPeriodResponse = {
  finalizePiPeriod: Pi;
};

export type FinalizePiPeriodVars = {
  id: string;
};

export type ProjectPiObjective = {
  id: string;
  objective: string;
  businessValueRank: number;
  achievementScore: number;
  businessValue?: string;
  description?: string;
  project: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
};

export type GetProjectPiObjectivesResponse = {
  projectPiObjectives: GqlPage<ProjectPiObjective>;
};

export type GetProjectPiObjectivesVars = {
  input: {
    filter?: { projectId?: string; periodId?: string; metricId?: string };
    page?: PageInput;
  };
};

export type DeletePiObjectiveScoreResponse = {
  deletePiObjectiveScore: { message: string };
};

export type DeletePiObjectiveScoreVars = {
  id: string;
};

export type MetricScore = {
  metricId: string;
  achievedScore: number;
};

export type ProjectScoreResult = {
  project: {
    id: string;
    name: string;
    status: string;
  };
  /** One entry per metric column; null where the project's framework does not score that metric. */
  metricScores: (MetricScore | null)[];
  targetAchievement: number;
};

export type GetProjectScoresWithTargetAchievementResponse = {
  getProjectScoresWithTargetAchievement: {
    piPeriod: {
      id: string;
      code: string;
    };
    metricColumns: string[];
    projectScores: ProjectScoreResult[];
  };
};

export type GetProjectScoresWithTargetAchievementVars = {
  piPeriodId: string;
  frameworkId: string;
};

export type ProjectScoresWithTargetAchievement =
  GetProjectScoresWithTargetAchievementResponse['getProjectScoresWithTargetAchievement'];

export type FileUploadMetadataInput = {
  fileName: string;
};

export type DuplicateFileUploadError = {
  code: 'DUPLICATE_FILE_UPLOAD';
  uploadedAt: string;
  uploadedBy: UploadedByUser;
  recordCount: number;
};

export type BatchImportRecord = {
  id: string;
  fileName: string;
  importType: 'METRIC_SCORES' | 'PI_OBJECTIVES';
  recordCount: number;
  uploadedAt: string;
  uploadedBy: UploadedByUser;
};

export type BatchMetricScoreRowError = {
  rowIndex: number;
  projectId: string;
  messages: string[];
};

export type BatchMetricScoreImportResult = {
  saved: Array<{
    id: string;
    achievedScore: number;
    project: { id: string; name: string };
    metric: { id: string; name: string };
    batchImportRecord: Pick<BatchImportRecord, 'id' | 'fileName' | 'uploadedAt'> | null;
  }>;
  rowErrors: BatchMetricScoreRowError[];
};

export type SubmitBatchProjectMetricScoresResponse = {
  submitBatchProjectMetricScores: BatchMetricScoreImportResult;
};

export type SubmitBatchProjectMetricScoresVars = {
  periodId: string;
  inputs: Array<{
    projectId: string;
    scores: ProjectMetricScoreInput[];
  }>;
  fileUploadMetadata?: FileUploadMetadataInput;
  force?: boolean;
};

export type BatchPiObjectiveRowError = {
  rowIndex: number;
  projectId: string;
  businessValueRank: number | null;
  achievementScore: number | null;
  messages: string[];
};

export type BatchPiObjectiveImportResult = {
  saved: Array<{
    id: string;
    project: { id: string; name: string };
    piPeriod: { id: string };
    createdAt: string;
    updatedAt: string;
    batchImportRecord: Pick<BatchImportRecord, 'id' | 'fileName' | 'uploadedAt'> | null;
  }>;
  rowErrors: BatchPiObjectiveRowError[];
};

export type SubmitBatchProjectPiObjectiveScoresResponse = {
  submitBatchProjectPiObjectiveScores: BatchPiObjectiveImportResult;
};

export type SubmitBatchProjectPiObjectiveScoresVars = {
  inputs: Array<{
    projectId: string;
    piPeriodId: string;
    objectives: PiObjectiveInput[];
  }>;
  fileUploadMetadata?: FileUploadMetadataInput;
  force?: boolean;
};

export type PiTargetAchievementExportRow = {
  targetAchievementScore: number | null;
  project: { id: string; name: string };
  scoringFramework: { id: string; name: string } | null;
  metricScores: { metricId: string; metricName: string; achievedScore: number | null }[];
  calculationDate: string | null;
};

export type PiTargetAchievementExportData = {
  piPeriod: { code: string };
  projectAchievements: PiTargetAchievementExportRow[];
  /** Every metric of every framework used in the PI. */
  metrics: { id: string; name: string; weight: number }[];
  generatedBy: string;
  generatedAt: string;
};

export type GetPiTargetAchievementExportDataResponse = {
  getPiTargetAchievementExportData: PiTargetAchievementExportData;
};

export type GetPiTargetAchievementExportDataVars = {
  piPeriodId: string;
};
