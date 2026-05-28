import { PerformanceMetric } from '@features/configurations/configurations.interfaces';
import { ScoringFramework } from '@features/configurations/types/scoring-framework.types';
import { ResourcePageTab } from '@features/resources/types/resource.types';
import type { PiProject, ProjectScore } from '@core/types/project.types';

export type PiDetailTab = 'overview' | 'projects' | 'project-scores';

export type PiDetailState = {
  piId: string | null;
  activeTab: PiDetailTab;
  projects: PiProject[];
  projectScores: ProjectScore[];
  visibleMetricColumns: string[];
};

export type PiState = {
  searchQuery: string;
  statusFilter: string;
  showCreateModal: boolean;
  openMenuId: string | null;
  currentPage: number;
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
  metricsInitialized: boolean;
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
  viewingFramework: ScoringFramework | null;
  currentPage: number;
};

export type ResourcesState = {
  activeTab: ResourcePageTab;
  clockItMonth: number | null;
  clockItYear: number | null;
  clockItProjectId: string;
};
