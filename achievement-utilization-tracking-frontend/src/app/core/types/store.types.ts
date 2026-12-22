import type {
  HeldStabilityChange,
  StabilitySyncInfo,
} from '@core/types/operational-stability.types';
import type { ArmDashboardLink } from '@core/types/arm-service.types';
import type { SkipTabValue } from '@helpers/bonus-skips.utils';
import { FrameworkMetricRow, PerformanceMetric } from '@core/types/configuration.types';
import type { FormTemplate, TemplateStatus } from '@core/types/form-template.types';
import type {
  ObjectiveScoreRow,
  PiProject,
  Project,
  ProjectAssignmentScores,
  ProjectFrameworkScoreSnapshot,
  ProjectFrameworkAssignmentEvent,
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
import { ClockItSyncRange, ResourcePageTab } from './resource.types';
import { SonarProject } from './sonar-project.types';
import type { UploadedByUser } from './user.types';
import { StaffingView } from '@core/enums/staffing-view.enum';
import type { ViewMode } from '@core/types/bonus-calculator.types';

type NullableString = string | null;

export type PiDetailTab = 'overview' | 'projects' | 'project-scores';
export type ProjectScoresExportFormat = 'excel' | 'pdf';

export type PiDetailState = {
  piId: NullableString;
  activeTab: PiDetailTab;
  projects: PiProject[];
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
  pendingFinalizePi: Pi | null;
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
  pendingDeactivateId: NullableString;
  viewingFrameworkId: NullableString;
};

export type UploadScoresType = 'project-scores' | 'pi-objectives';

export type PiDetailStateExtended = PiDetailState & {
  detailedPi: Pi | null;
  isDetailedLoading: boolean;
  pendingDeleteProjectId: NullableString;
  assignFrameworkProjectId: NullableString;
  /** Framework names assigned to projects during this visit, keyed by project id. */
  assignedFrameworkNames: Record<string, string>;
  /** The ids of those frameworks, keyed by project id (used to open a project's metrics). */
  assignedFrameworkIds: Record<string, string>;
  /** Every metric scored by the PI's frameworks, each listed once. */
  frameworkMetrics: { id: string; name: string; weight: number }[];
  /** The ids of the metrics each framework scores, keyed by framework id. */
  frameworkMetricIds: Record<string, string[]>;
  showAssignPiFramework: boolean;
  /** The PI framework whose metrics are being viewed. */
  viewingPiFrameworkId: NullableString;
  /** The PI framework being assigned to several projects. */
  assignToProjectsFrameworkId: NullableString;
  /** A framework change the backend refused because scores exist, waiting to be confirmed. */
  pendingForcedAssignment: PendingForcedAssignment | null;
  showUploadModal: boolean;
  showAddScoresModal: boolean;
  showAddProjectModal: boolean;
  /** The PI framework chosen in the Add project dialog for the projects being added, or ''. */
  addProjectFrameworkId: string;
  showManageColumns: boolean;
  draftMetricColumns: string[];
  metricScoresMap: Record<string, string | undefined>;
  metricScoreErrors: Record<string, string>;
  linkedSonarProjects: SonarProject[];
  stabilityDashboards: ArmDashboardLink[];
  piObjectivesScore: number | null;
  selectedProjectIds: string[];
  selectedProjectId: NullableString;
  projectSearchQuery: string;
  addProjectDropdownOpen: boolean;
  projectOpenMenuId: NullableString;
  projectCurrentPage: number;
  /** Framework id the Projects tab is narrowed to, NO_FRAMEWORK_FILTER, or '' for every project. */
  projectFrameworkFilter: string;
  /** Text typed in the Projects tab search box; matches project names. */
  projectTableSearch: string;
  /** Framework id the Project Scores tab is narrowed to, or '' for every framework the PI uses. */
  projectScoresFrameworkFilter: string;
  /** Text typed in the Project Scores tab search box; matches project names. */
  projectScoresSearch: string;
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
  isSyncingStability: boolean;
  /** Projects whose last Operation Stability sync failed or was partial, by id, with the reason. */
  unsyncedStability: Record<string, string>;
  /** How each project's last Operational Stability sync ended, by project id. Survives a reload. */
  stabilitySync: Record<string, StabilitySyncInfo>;
  stabilityConflict: StabilityConflict | null;
  /** Projects whose re-synced Operational Stability value a completed PI holds for review, by id. */
  heldStability: Record<string, HeldStabilityChange>;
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

/** The skipped-rows page: which bonus period it shows and how the list is narrowed down. */
export type BonusSkipsState = {
  bonusPeriodId: NullableString;
  bonusPeriodCode: NullableString;
  /** The bonus period's dates, "yyyy-MM-dd", used when a row names no month to re-sync. */
  periodRange: ClockItSyncRange | null;
  loading: boolean;
  /** A re-sync start date picked by the user, "yyyy-MM-dd", or null to use the default. */
  syncFrom: NullableString;
  /** A re-sync end date picked by the user, "yyyy-MM-dd", or null to use the default. */
  syncTo: NullableString;
  /** The reason tab on screen: a skip reason, or `ALL_SKIPS_TAB` for every row. */
  activeTab: SkipTabValue;
  search: string;
  /** A `SKIP_BILLABILITY_FILTERS` value, or '' for every row. */
  billability: string;
  /** The page of rows on screen, starting at 1. */
  currentPage: number;
  /** How many rows a page holds. */
  pageSize: number;
};

export type BonusCalculatorState = {
  bonusPeriodId: NullableString;
  viewMode: ViewMode;
  employeeSearch: string;
  selectedMonth: string;
  currentPage: number;
  pageSize: number;
  selectedEmployee: BonusScoresSelectedEmployee | null;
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
  /** True while a Bonus Scores export file is being prepared. */
  exportingBonusScores: boolean;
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
  /** True while an export file is being prepared. */
  exporting: boolean;
};

/** A framework change that needs the user's confirmation because it would delete submitted scores. */
export type PendingForcedAssignment = {
  /** The dialog the assignment came from: one project's row action, or the several-projects dialog. */
  source: 'project' | 'projects';
  frameworkId: string;
  frameworkName: string;
  projectIds: string[];
  /** The projects whose submitted scores the change would delete. */
  blockedProjectNames: string[];
};

export type ViewFrameworkModalState = {
  frameworkId: string;
  loading: boolean;
  saving: boolean;
  isEditing: boolean;
  canModifyFramework: boolean;
  frameworkName: string;
  frameworkStatus: 'Active' | 'Deactivated' | '';
  usage: string;
  metricRows: FrameworkMetricRow[];
  /** The PI codes the framework is attached to, or null when they could not be read. */
  piCodes: string[] | null;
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

export type AssignmentScoresStatus = 'idle' | 'loading' | 'loaded' | 'not-found' | 'error';

export type ProjectDetailTab = 'programIncrement' | 'stakeholders';

export type ProjectDetailState = {
  projectId: NullableString;
  activeTab: ProjectDetailTab;
  stakeholdersModalOpen: boolean;
  currentPage: number;
  pageSize: number;
  employeesOnboardCount: number;
  viewingFrameworkId: NullableString;
  /** The id of the history row whose card is open. */
  selectedAssignmentId: NullableString;
  assignmentScoresStatus: AssignmentScoresStatus;
  /** The scores of the open card's assignment, once loaded. */
  assignmentScores: ProjectAssignmentScores | null;
  /** The scoring framework assignments made to the project, newest first. */
  frameworkAssignments: ProjectFrameworkAssignmentEvent[];
  /** The frameworks replaced for the project, each with the scores it had when it was replaced. */
  replacedFrameworkScores: ProjectFrameworkScoreSnapshot[];
};

/** A project whose manually entered Operation Stability differs from SLA Monitor's value. */
export type StabilityConflict = {
  projectName: string;
  metricId: string;
  saved: number;
  synced: number;
};
