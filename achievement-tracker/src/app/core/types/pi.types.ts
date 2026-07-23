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
  scoringFramework?: {
    id: string;
    name: string;
    totalWeight: number;
    metricConfigurations: {
      id: string;
      weight: number;
      metric: {
        id: string;
        name: string;
        isActive: boolean;
      };
    }[];
  };
};

export type CreatePiInput = {
  startDate: Date | null;
  endDate: Date | null;
  scoringFrameworkId: string;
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
  input: { startDate: string; endDate: string; frameworkId: number };
};

export type UpdatePiPeriodVars = {
  id: number;
  input: { status?: PiStatus; startDate?: string; endDate?: string; frameworkId?: number };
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
  businessValue: number;
  achievementScore: number;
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
    businessValue: number;
    achievementScore: number;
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

export type ComputeProjectFeedbackScoreResponse = {
  computeProjectFeedbackScore: ProjectFeedbackScore;
};

export type ComputeProjectFeedbackScoreVars = {
  projectId: string;
  piPeriodId: string;
};

export type GetProjectFeedbackScoresResponse = {
  projectFeedbackScores: ProjectFeedbackScore[];
};

export type GetProjectFeedbackScoresVars = {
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
  businessValue: number;
  achievementScore: number;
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
  metricScores: MetricScore[];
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
};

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
  businessValue: number | null;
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

export type PiTargetAchievementExportData = {
  piPeriod: { code: string };
  projectAchievements: {
    targetAchievementScore: number | null;
    project: { name: string };
    metricScores: { metricName: string; achievedScore: number | null }[];
    calculationDate: string;
  }[];
  metrics: { name: string; weight: number }[];
  scoringFramework: { name: string };
  generatedBy: string;
  generatedAt: string;
};

export type GetPiTargetAchievementExportDataResponse = {
  getPiTargetAchievementExportData: PiTargetAchievementExportData;
};

export type GetPiTargetAchievementExportDataVars = {
  piPeriodId: string;
};
