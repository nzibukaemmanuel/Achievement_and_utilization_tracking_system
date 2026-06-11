import { PerformanceMetric } from '@core/types/configuration.types';
import type { ObjectiveScoreRow, PiProject, ProjectScore } from '@core/types/project.types';
import { Pi } from './pi.types';

export type PiDetailTab = 'overview' | 'projects' | 'project-scores';

export type PiDetailState = {
  piId: string | null;
  activeTab: PiDetailTab;
  projects: PiProject[];
  allAvailableProjects: PiProject[];
  projectScores: ProjectScore[];
  metricColumns: string[];
  visibleMetricColumns: string[];
};

export type PiState = {
  searchQuery: string;
  statusFilter: string;
  showCreateModal: boolean;
  openMenuId: string | null;
  currentPage: number;
  pendingDeletePi: Pi | null;
};
export type GlobalMetricsState = {
  searchQuery: string;
  selectedStatus: string;
  editingRowId: string | null;
  openMenuId: string | null;
  showAddModal: boolean;
  currentPage: number;
};

export type ConfigurationsEditorState = {
  metrics: readonly PerformanceMetric[];
  hasAttemptedSave: boolean;
  offendingMetricId: string | null;
  pendingDeleteId: string | null;
  showSaveModal: boolean;
  currentPage: number;
};

export type ConfigurationsPageState = {
  searchQuery: string;
  selectedStatus: string;
  openMenuId: string | null;
  pendingDeleteId: string | null;
  pendingActivateId: string | null;
  viewingFrameworkId: string | null;
  currentPage: number;
};

export type UploadScoresType = 'project-scores' | 'pi-objectives';

export type PiDetailStateExtended = PiDetailState & {
  detailedPi: Pi | null;
  pendingDeleteProjectId: string | null;
  showUploadModal: boolean;
  showAddScoresModal: boolean;
  showAddProjectModal: boolean;
  showManageColumns: boolean;
  draftMetricColumns: string[];
  metricScoresMap: Record<string, number | undefined>;
  piObjectivesScore: number | null;
  selectedProjectIds: string[];
  selectedProjectId: string | null;
  addProjectDropdownOpen: boolean;
  openBonusDropdownId: string | null;
  bonusDropdownPos: { top: number; left: number };
  projectOpenMenuId: string | null;
  uploadDropdownOpen: boolean;
  uploadScoresType: UploadScoresType | null;
  uploadFileName: string | null;
  uploadPreviewColumns: string[];
  uploadPreviewRows: Record<string, string>[];
  uploadParseError: string | null;
  uploadSubmitting: boolean;
  duplicateFileUploadError: { uploadedAt: string; uploadedBy: string; recordCount: number } | null;
  isExporting: boolean;
  uploadRowErrors: Record<number, string[]> | null;
  uploadSavedCount: number | null;
  uploadValidRowCount: number | null;
};

export type PiObjectiveScoresState = {
  piId: string;
  projectId: string | null;
  piCode: string;
  rows: ObjectiveScoreRow[];
  loading: boolean;
  saving: boolean;
  pendingDeleteRowId: string | null;
};

export type BonusCalculatorState = {
  piPeriodId: string | null;
  employeeSearch: string;
  selectedMonth: string;
  currentPage: number;
};

export type BonusScoresSelectedEmployee = {
  id: string;
  fullName: string;
  seniorityLevel: string;
};

export type BonusScoresState = {
  piPeriodId: string | null;
  currentPage: number;
  selectedEmployee: BonusScoresSelectedEmployee | null;
};
