import { FrameworkMetricRow, PerformanceMetric } from '@core/types/configuration.types';
import type { FormTemplate, TemplateStatus } from '@core/types/form-template.types';
import type {
  ObjectiveScoreRow,
  PiProject,
  Project,
  ProjectScore,
} from '@core/types/project.types';
import type {
  BonusCapOverrideEntry,
  BonusPeriod,
  BonusPeriodListItem,
  BonusPeriodProjectScore,
} from './bonus-period.types';
import type { PageMeta } from './gql-page.types';
import { Pi } from './pi.types';
import { ResourcePageTab } from './resource.types';
import { SonarProject } from './sonar-project.types';
import type { UploadedByUser } from './user.types';
import { StaffingView } from '@core/enums/staffing-view.enum';
import type { ViewMode } from '@core/types/bonus-calculator.types';

type NullableString = string | null;

export type PiDetailTab = 'overview' | 'projects' | 'project-scores';

export type PiDetailState = {
  piId: NullableString;
  activeTab: PiDetailTab;
  projects: PiProject[];
  projectsTableRows: PiProject[];
  projectsTableMeta: PageMeta;
  projectsTableLoading: boolean;
  projectsPageSize: number;
  allAvailableProjects: PiProject[];
  projectScores: ProjectScore[];
  metricColumns: string[];
  visibleMetricColumns: string[];
};

export type PiState = {
  searchQuery: string;
  statusFilter: string;
  showCreateModal: boolean;
  openMenuId: NullableString;
  currentPage: number;
  pageSize: number;
  pendingDeletePi: Pi | null;
};

export type BonusPeriodState = {
  searchQuery: string;
  statusFilter: string;
  dateRangeStart: NullableString;
  dateRangeEnd: NullableString;
  showCreateModal: boolean;
  openMenuId: NullableString;
  currentPage: number;
  pendingDeleteBonusPeriod: BonusPeriodListItem | null;
};

export type BonusPeriodDetailTab = 'client' | 'internal' | 'cap-history';

export type BonusPeriodDetailState = {
  bonusPeriodId: NullableString;
  detailedBonusPeriod: BonusPeriod | null;
  activeTab: BonusPeriodDetailTab;
  clientCurrentPage: number;
  internalCurrentPage: number;
  pageSize: number;
  clientProjectScores: BonusPeriodProjectScore[];
  internalProjectScores: BonusPeriodProjectScore[];
  detailLoading: boolean;
  showAddProjectModal: boolean;
  selectedProjectIds: string[];
  projectSearchQuery: string;
  addProjectDropdownOpen: boolean;
  availableClientProjects: Project[];
  availableProjectsLoading: boolean;
  capHistoryItems: BonusCapOverrideEntry[];
  capHistoryPage: number;
  capHistoryPageSize: number;
  capHistoryMeta: PageMeta;
  capHistorySearch: string;
  historyLoading: boolean;
};
export type GlobalMetricsState = {
  searchQuery: string;
  selectedStatus: string;
  editingRowId: NullableString;
  openMenuId: NullableString;
  showAddModal: boolean;
};

export type ConfigurationsEditorState = {
  metrics: readonly PerformanceMetric[];
  hasAttemptedSave: boolean;
  pendingDeleteId: NullableString;
  showSaveModal: boolean;
  currentPage: number;
  pageSize: number;
  loadingDuplicate: boolean;
};

export type ConfigurationsPageState = {
  searchQuery: string;
  selectedStatus: string;
  openMenuId: NullableString;
  pendingDeleteId: NullableString;
  pendingActivateId: NullableString;
  viewingFrameworkId: NullableString;
};

export type UploadScoresType = 'project-scores' | 'pi-objectives';

export type PiDetailStateExtended = PiDetailState & {
  detailedPi: Pi | null;
  isDetailedLoading: boolean;
  pendingDeleteProjectId: NullableString;
  showUploadModal: boolean;
  showAddScoresModal: boolean;
  showAddProjectModal: boolean;
  showManageColumns: boolean;
  draftMetricColumns: string[];
  metricScoresMap: Record<string, string | undefined>;
  metricScoreErrors: Record<string, string>;
  linkedSonarProjects: SonarProject[];
  piObjectivesScore: number | null;
  selectedProjectIds: string[];
  selectedProjectId: NullableString;
  projectSearchQuery: string;
  addProjectDropdownOpen: boolean;
  openBonusDropdownId: NullableString;
  bonusDropdownPos: { top: number | null; bottom: number | null; left: number };
  projectOpenMenuId: NullableString;
  projectCurrentPage: number;
  projectScoresCurrentPage: number;
  projectScoresPageSize: number;
  uploadDropdownOpen: boolean;
  uploadScoresType: UploadScoresType | null;
  uploadFileName: NullableString;
  uploadPreviewColumns: string[];
  uploadPreviewRows: Record<string, string>[];
  uploadParseError: NullableString;
  uploadSubmitting: boolean;
  duplicateFileUploadError: {
    uploadedAt: string;
    uploadedBy: UploadedByUser;
    recordCount: number;
  } | null;
  isExporting: boolean;
  isSavingScores: boolean;
  isEditingScores: boolean;
  scoreEdits: Record<string, Record<string, string>>;
  scoreEditErrors: Record<string, Record<string, string>>;
  uploadRowErrors: Record<number, string[]> | null;
  uploadSavedCount: number | null;
  uploadValidRowCount: number | null;
};

export type PiObjectiveScoresState = {
  piId: string;
  projectId: NullableString;
  projectName: string;
  piCode: string;
  piStatus: NullableString;
  returnTab: string;
  rows: ObjectiveScoreRow[];
  loading: boolean;
  saving: boolean;
  pendingDeleteRowId: NullableString;
};

export type BonusCalculatorState = {
  bonusPeriodId: NullableString;
  viewMode: ViewMode;
  employeeSearch: string;
  selectedMonth: string;
  currentPage: number;
  pageSize: number;
  selectedEmployee: BonusScoresSelectedEmployee | null;
  isEditingSalary: boolean;
  salaryEdits: Record<string, string>;
  salaryEditErrors: Record<string, string>;
  savingSalary: boolean;
  maxPercentFilter: 'all' | 'pending' | 'filled';
  countryFilter: string;
  staffingView: StaffingView;
  isEditingCap: boolean;
  capEdits: Record<string, string>;
  capEditErrors: Record<string, string>;
  savingCap: boolean;
  finalizingBonusPeriod: boolean;
  finalizingCaps: boolean;
  isConfirmingFinalizeBonusPeriod: boolean;
  isConfirmingFinalizeCaps: boolean;
  finalizedByName: NullableString;
  finalizedAt: NullableString;
};

export type DashboardTab = 'overview' | 'allocation-trends' | 'bonus-expenditure';
export type AllocationViewMode = 'project' | 'team';
export type BonusViewMode = 'headcount' | 'bonus-fte' | 'max-amount';
export type OverviewTableMode = 'pi' | 'bonus-period';

export type DashboardState = {
  openMenuId: NullableString;
  activeTab: DashboardTab;
  allocationViewMode: AllocationViewMode;
  bonusViewMode: BonusViewMode;
  selectedBonusPeriod: string;
  resolvedBonusPeriodPiId: string | null;
  selectedBonusCountry: string;
  exporting: boolean;
  exportDropdownOpen: boolean;
  exportMenuPosition: { top: number; left: number };
};

export type BonusScoresSelectedEmployee = {
  id: string;
  fullName: string;
  seniorityLevel: string;
  score: number;
};

export type BonusScoresState = {
  bonusPeriodId: string | null;
  currentPage: number;
  pageSize: number;
  selectedEmployee: BonusScoresSelectedEmployee | null;
  search: string;
  projectFilter: string;
  countryFilter: string;
};

export type ViewFrameworkModalState = {
  frameworkId: string;
  loading: boolean;
  saving: boolean;
  isEditing: boolean;
  isAdminOrDeliveryCoach: boolean;
  frameworkName: string;
  usage: string;
  metricRows: FrameworkMetricRow[];
  piCodes: string[];
  editName: string;
  editMetrics: FrameworkMetricRow[];
};

export type FormTemplatesState = {
  searchQuery: string;
  selectedStatus: TemplateStatus | '';
  selectedAvailability: 'ACTIVE' | 'INACTIVE' | '';
  currentPage: number;
  pageSize: number;
  currentTemplateId: NullableString;
  currentTemplate: FormTemplate | null;
  detailLoading: boolean;
  openMenuId: NullableString;
  pendingDeleteTemplateId: NullableString;
  questionModalOpen: boolean;
  editingQuestionId: NullableString;
  pendingDeleteQuestionId: NullableString;
  previewingTemplateId: NullableString;
  pendingPublishTemplateId: NullableString;
  pendingActivateTemplateId: NullableString;
};

export type ResourcesState = {
  clockItMonth: number | null;
  clockItYear: number | null;
  clockItProjectId: string;
  tabsLoaded: Record<ResourcePageTab, boolean>;
};

export type ProjectDetailTab = 'programIncrement' | 'stakeholders';

export type ProjectDetailState = {
  projectId: NullableString;
  activeTab: ProjectDetailTab;
  stakeholdersModalOpen: boolean;
  currentPage: number;
  pageSize: number;
  employeesOnboardCount: number;
};
