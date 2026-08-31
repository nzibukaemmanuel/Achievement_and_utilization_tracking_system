import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { patchState } from '@ngrx/signals';
import { unprotected } from '@ngrx/signals/testing';
import { PiDetailStore } from './pi-detail.store';
import { PiService } from '@core/services/pi/pi.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { ToastService } from '@core/services/toast/toast.service';
import { ExcelService } from '@core/services/excel/excel.service';
import { UploadPreviewStateService } from '@core/services/upload-preview-state.service';
import type { Pi } from '@core/types/pi.types';
import { Project } from '@core/types/project.types';

const makeDetailedPi = (): Pi => ({
  id: 'pi-1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'ONGOING',
  scoringFramework: {
    id: 'fw-1',
    name: 'Standard',
    totalWeight: 100,
    metricConfigurations: [
      { id: 'mc-1', weight: 0.5, metric: { id: 'm-1', name: 'Quality', isActive: true } },
      { id: 'mc-2', weight: 0.5, metric: { id: 'm-2', name: 'Delivery', isActive: true } },
    ],
  },
});

const makeProject = (overrides: Partial<Project> = {}): Project => ({
  id: 'p-1',
  name: 'Project Alpha',
  type: 'External',
  bonusEligibility: 'Client',
  status: 'Active',
  ...overrides,
});

describe('PiDetailStore', () => {
  let store: InstanceType<typeof PiDetailStore>;
  let mockPiService: {
    loading: ReturnType<typeof signal<boolean>>;
    getById: ReturnType<typeof vi.fn>;
    getProjectScores: ReturnType<typeof vi.fn>;
    unassignProjects: ReturnType<typeof vi.fn>;
    assignProjects: ReturnType<typeof vi.fn>;
    addPiObjectiveScore: ReturnType<typeof vi.fn>;
    submitProjectMetricScores: ReturnType<typeof vi.fn>;
    computeTargetAchievement: ReturnType<typeof vi.fn>;
    computePiTargetAchievement: ReturnType<typeof vi.fn>;
    getPiTargetAchievementExportData: ReturnType<typeof vi.fn>;
    submitBatchProjectMetricScores: ReturnType<typeof vi.fn>;
    submitBatchProjectPiObjectiveScores: ReturnType<typeof vi.fn>;
  };
  let mockProjectsService: {
    loading: ReturnType<typeof signal<boolean>>;
    projects: ReturnType<typeof signal<readonly Project[]>>;
    loadByPiPeriod: ReturnType<typeof vi.fn>;
    getAllProjects: ReturnType<typeof vi.fn>;
    updateBonusEligibility: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  let mockSonarProjectsService: { fetchLinkedByProject: ReturnType<typeof vi.fn> };
  let mockExcelService: {
    downloadTemplate: ReturnType<typeof vi.fn>;
    downloadExport: ReturnType<typeof vi.fn>;
    parseFile: ReturnType<typeof vi.fn>;
  };
  let mockUploadPreviewState: { set: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockPiService = {
      loading: signal(false),
      getById: vi.fn().mockResolvedValue(makeDetailedPi()),
      getProjectScores: vi.fn().mockResolvedValue({ projectScores: [], metricColumns: [] }),
      unassignProjects: vi.fn().mockResolvedValue(undefined),
      assignProjects: vi.fn().mockResolvedValue(undefined),
      addPiObjectiveScore: vi.fn().mockResolvedValue(undefined),
      submitProjectMetricScores: vi.fn().mockResolvedValue(undefined),
      computeTargetAchievement: vi.fn().mockResolvedValue(undefined),
      computePiTargetAchievement: vi.fn().mockResolvedValue(undefined),
      getPiTargetAchievementExportData: vi.fn(),
      submitBatchProjectMetricScores: vi.fn().mockResolvedValue({ saved: [], rowErrors: [] }),
      submitBatchProjectPiObjectiveScores: vi.fn().mockResolvedValue({ saved: [], rowErrors: [] }),
    };
    mockProjectsService = {
      loading: signal(false),
      projects: signal<readonly Project[]>([]),
      loadByPiPeriod: vi.fn().mockResolvedValue(undefined),
      getAllProjects: vi.fn().mockResolvedValue([]),
      updateBonusEligibility: vi.fn().mockResolvedValue(undefined),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };
    mockSonarProjectsService = { fetchLinkedByProject: vi.fn().mockResolvedValue([]) };
    mockExcelService = {
      downloadTemplate: vi.fn(),
      downloadExport: vi.fn(),
      parseFile: vi.fn().mockResolvedValue([]),
    };
    mockUploadPreviewState = { set: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        PiDetailStore,
        provideRouter([]),
        { provide: PiService, useValue: mockPiService },
        { provide: ProjectsService, useValue: mockProjectsService },
        { provide: ToastService, useValue: mockToast },
        { provide: SonarProjectsService, useValue: mockSonarProjectsService },
        { provide: ExcelService, useValue: mockExcelService },
        { provide: UploadPreviewStateService, useValue: mockUploadPreviewState },
      ],
    });
    store = TestBed.inject(PiDetailStore);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  afterEach(() => vi.clearAllMocks());

  it('initialises with null detailedPi', () => {
    expect(store.detailedPi()).toBeNull();
  });

  it('initialises with overview activeTab', () => {
    expect(store.activeTab()).toBe('overview');
  });

  it('initialises with empty projects', () => {
    expect(store.projects()).toEqual([]);
  });

  describe('load', () => {
    it('sets piId and loads detailedPi', async () => {
      await store.load('pi-1');
      expect(store.piId()).toBe('pi-1');
      expect(store.detailedPi()?.id).toBe('pi-1');
    });

    it('maps metric configurations from scoringFramework', async () => {
      await store.load('pi-1');
      expect(store.metricsWithWeights().length).toBe(2);
      expect(store.metricsWithWeights()[0].name).toBe('Quality');
      expect(store.metricsWithWeights()[0].weight).toBe(0.5);
    });

    it('computes piPeriod from start and end dates', async () => {
      await store.load('pi-1');
      expect(store.piPeriod()).toContain('Jan');
      expect(store.piPeriod()).toContain('Mar');
    });

    it('maps project scores from the service', async () => {
      mockPiService.getProjectScores.mockResolvedValue({
        projectScores: [
          {
            project: { id: 'p-1', name: 'Alpha' },
            targetAchievement: 80,
            metricScores: [{ achievedScore: 75 }],
          },
        ],
        metricColumns: ['Quality'],
      });
      await store.load('pi-1');
      expect(store.projectScores().length).toBe(1);
      expect(store.projectScores()[0].projectName).toBe('Alpha');
    });

    it('sets visibleMetricColumns when empty', async () => {
      mockPiService.getProjectScores.mockResolvedValue({
        projectScores: [],
        metricColumns: ['Quality'],
      });
      await store.load('pi-1');
      expect(store.visibleMetricColumns()).toContain('Target Achievement');
    });

    it('does not eagerly fetch the full org-wide project catalog', async () => {
      await store.load('pi-1');
      expect(mockProjectsService.getAllProjects).not.toHaveBeenCalled();
    });

    it('fetches the PI-period project list exactly once (no duplicate paginated call)', async () => {
      await store.load('pi-1');
      expect(mockProjectsService.loadByPiPeriod).toHaveBeenCalledTimes(1);
      expect(mockProjectsService.loadByPiPeriod).toHaveBeenCalledWith('pi-1');
    });

    it('paginates the already-loaded project list client-side', async () => {
      mockProjectsService.projects.set(
        Array.from({ length: 12 }, (_, i) => makeProject({ id: `p-${i}` })),
      );
      await store.load('pi-1');
      expect(store.paginatedProjects().length).toBe(10);
      expect(store.projectsTotalElements()).toBe(12);
    });
  });

  describe('setTab', () => {
    it('updates the activeTab', () => {
      store.setTab('projects');
      expect(store.activeTab()).toBe('projects');
    });

    it('switches back to overview', () => {
      store.setTab('projects');
      store.setTab('overview');
      expect(store.activeTab()).toBe('overview');
    });
  });

  describe('updateProjectBonusEligible', () => {
    it('updates the bonusEligible field for the given project', async () => {
      mockProjectsService.projects.set([makeProject({ id: 'p-1' })]);
      mockProjectsService.loadByPiPeriod.mockImplementation(() => Promise.resolve());
      await store.load('pi-1');

      store.updateProjectBonusEligible('p-1', 'Internal Approved');
      const proj = store.projects().find((p) => p.id === 'p-1');
      if (proj) {
        expect(proj.bonusEligible).toBe('Internal Approved');
      }
    });
  });

  describe('openDeleteConfirm / cancelDelete', () => {
    it('openDeleteConfirm sets pendingDeleteProjectId', () => {
      store.openDeleteConfirm('p-1');
      expect(store.pendingDeleteProjectId()).toBe('p-1');
    });

    it('cancelDelete clears pendingDeleteProjectId', () => {
      store.openDeleteConfirm('p-1');
      store.cancelDelete();
      expect(store.pendingDeleteProjectId()).toBeNull();
    });
  });

  describe('removeProject', () => {
    it('does nothing when piId or projectId is null', async () => {
      await store.removeProject();
      expect(mockPiService.unassignProjects).not.toHaveBeenCalled();
    });

    it('calls unassignProjects and removes the project on success', async () => {
      await store.load('pi-1');
      store.openDeleteConfirm('p-1');
      await store.removeProject();
      expect(mockPiService.unassignProjects).toHaveBeenCalledWith('pi-1', ['p-1']);
      expect(mockToast.success).toHaveBeenCalledWith('Project removed from PI successfully.');
      expect(store.pendingDeleteProjectId()).toBeNull();
    });
  });

  describe('assignProjects', () => {
    it('does nothing when piId is null', async () => {
      await store.assignProjects(['p-1']);
      expect(mockPiService.assignProjects).not.toHaveBeenCalled();
    });

    it('calls assignProjects and shows success toast', async () => {
      await store.load('pi-1');
      await store.assignProjects(['p-2']);
      expect(mockPiService.assignProjects).toHaveBeenCalledWith('pi-1', ['p-2']);
      expect(mockToast.success).toHaveBeenCalledWith('Projects assigned to PI successfully.');
    });

    it('blocks Client and Client Non-Billable projects with a validation message', async () => {
      mockProjectsService.getAllProjects.mockResolvedValue([
        makeProject({ id: 'p-1', bonusEligibility: 'Client' }),
        makeProject({ id: 'p-2', bonusEligibility: 'Client Non-Billable' }),
        makeProject({ id: 'p-3', bonusEligibility: 'Internal Approved' }),
      ]);
      await store.load('pi-1');
      await store.assignProjects(['p-1', 'p-2', 'p-3']);
      expect(mockPiService.assignProjects).toHaveBeenCalledWith('pi-1', ['p-3']);
      expect(mockToast.error).toHaveBeenCalledWith(
        'Only internal projects can be assigned to a PI period.',
      );
    });

    it('does not call assignProjects when every selected project is ineligible', async () => {
      mockProjectsService.getAllProjects.mockResolvedValue([
        makeProject({ id: 'p-1', bonusEligibility: 'Client' }),
      ]);
      await store.load('pi-1');
      await store.assignProjects(['p-1']);
      expect(mockPiService.assignProjects).not.toHaveBeenCalled();
      expect(mockToast.error).toHaveBeenCalledWith(
        'Only internal projects can be assigned to a PI period.',
      );
    });
  });

  describe('setVisibleColumns', () => {
    it('updates visibleMetricColumns', () => {
      store.setVisibleColumns(['Quality', 'Target Achievement']);
      expect(store.visibleMetricColumns()).toEqual(['Quality', 'Target Achievement']);
    });
  });

  describe('totalWeight computed', () => {
    it('returns 0 when no metrics', () => {
      expect(store.totalWeight()).toBe(0);
    });

    it('sums metric weights after load', async () => {
      await store.load('pi-1');
      expect(store.totalWeight()).toBe(1);
    });
  });

  describe('piPeriod computed', () => {
    it('returns em dash when there is no detailedPi', () => {
      expect(store.piPeriod()).toBe('—');
    });

    it('returns only the start month when there is no endDate', async () => {
      mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), endDate: null });
      await store.load('pi-1');
      expect(store.piPeriod()).not.toContain('-');
      expect(store.piPeriod()).toContain('Jan');
    });
  });

  describe('metricsWithWeights computed', () => {
    it('returns an empty array when there is no scoringFramework', async () => {
      mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), scoringFramework: null });
      await store.load('pi-1');
      expect(store.metricsWithWeights()).toEqual([]);
    });
  });

  describe('projectScores computed', () => {
    it('returns all project scores', async () => {
      mockPiService.getProjectScores.mockResolvedValue({
        projectScores: [
          { project: { id: 'p-1', name: 'Alpha' }, targetAchievement: 80, metricScores: [] },
        ],
        metricColumns: [],
      });
      await store.load('pi-1');
      expect(store.paginatedProjectScores().length).toBe(1);
    });

    it('includes a score row when the matching project cannot be found', async () => {
      mockPiService.getProjectScores.mockResolvedValue({
        projectScores: [
          { project: { id: 'unknown', name: 'Ghost' }, targetAchievement: 80, metricScores: [] },
        ],
        metricColumns: [],
      });
      await store.load('pi-1');
      expect(store.paginatedProjectScores().some((s) => s.id === 'unknown')).toBe(true);
    });
  });

  describe('projectScoreColumns computed', () => {
    it('marks metric columns as editable score cells while editing', async () => {
      mockPiService.getProjectScores.mockResolvedValue({
        projectScores: [],
        metricColumns: ['Quality'],
      });
      await store.load('pi-1');
      store.enterEditScores();
      const columns = store.projectScoreColumns();
      const qualityColumn = columns.find((c) => c.header === 'Quality');
      expect(qualityColumn && 'kind' in qualityColumn ? qualityColumn.kind : undefined).toBe(
        'score',
      );
    });

    it('renders a dash for missing metric scores when not editing', async () => {
      mockPiService.getProjectScores.mockResolvedValue({
        projectScores: [
          { project: { id: 'p-1', name: 'Alpha' }, targetAchievement: null, metricScores: [] },
        ],
        metricColumns: [],
      });
      await store.load('pi-1');
      const columns = store.projectScoreColumns();
      const targetColumn = columns.find((c) => c.header === 'Target Achievement');
      const cell = targetColumn && 'cell' in targetColumn ? targetColumn.cell : undefined;
      expect(cell?.(store.projectScores()[0])).toBe('-');
    });

    it('appends the % unit for a present metric score when not editing', async () => {
      mockPiService.getProjectScores.mockResolvedValue({
        projectScores: [
          { project: { id: 'p-1', name: 'Alpha' }, targetAchievement: 80, metricScores: [] },
        ],
        metricColumns: [],
      });
      await store.load('pi-1');
      const columns = store.projectScoreColumns();
      const targetColumn = columns.find((c) => c.header === 'Target Achievement');
      const cell = targetColumn && 'cell' in targetColumn ? targetColumn.cell : undefined;
      expect(cell?.(store.projectScores()[0])).toBe('80%');
    });
  });

  describe('canComputeAll computed', () => {
    it('is false when there are no project scores', () => {
      expect(store.canComputeAll()).toBe(false);
    });

    it('is false when there are no metric columns', async () => {
      mockPiService.getProjectScores.mockResolvedValue({
        projectScores: [
          {
            project: { id: 'p-1', name: 'Alpha' },
            targetAchievement: null,
            metricScores: [],
          },
        ],
        metricColumns: [],
      });
      await store.load('pi-1');
      expect(store.canComputeAll()).toBe(false);
    });

    it('is false when some project scores are missing a metric value', async () => {
      mockPiService.getProjectScores.mockResolvedValue({
        projectScores: [
          {
            project: { id: 'p-1', name: 'Alpha' },
            targetAchievement: null,
            metricScores: [{ metricName: 'Quality', achievedScore: null }],
          },
        ],
        metricColumns: ['Quality'],
      });
      await store.load('pi-1');
      expect(store.canComputeAll()).toBe(false);
    });

    it('is true when every project score has all metric values filled', async () => {
      mockPiService.getProjectScores.mockResolvedValue({
        projectScores: [
          {
            project: { id: 'p-1', name: 'Alpha' },
            targetAchievement: null,
            metricScores: [{ metricName: 'Quality', achievedScore: 90 }],
          },
        ],
        metricColumns: ['Quality'],
      });
      await store.load('pi-1');
      expect(store.canComputeAll()).toBe(true);
    });
  });

  describe('pagination computeds', () => {
    it('computes projectTotalPages and paginates projects', () => {
      mockProjectsService.projects.set(
        Array.from({ length: 12 }, (_, i) => makeProject({ id: `p-${i}`, name: `Project ${i}` })),
      );
      return store.load('pi-1').then(() => {
        expect(store.projectTotalPages()).toBeGreaterThan(1);
        expect(store.paginatedProjects().length).toBeLessThanOrEqual(store.projects().length);
      });
    });

    it('setProjectPage / nextProjectPage / prevProjectPage move within bounds', async () => {
      mockProjectsService.projects.set(
        Array.from({ length: 25 }, (_, i) => makeProject({ id: `p-${i}` })),
      );
      await store.load('pi-1');
      store.setProjectPage(2);
      expect(store.projectCurrentPage()).toBe(2);
      store.nextProjectPage();
      expect(store.projectCurrentPage()).toBeLessThanOrEqual(store.projectTotalPages());
      store.prevProjectPage();
      store.prevProjectPage();
      store.prevProjectPage();
      expect(store.projectCurrentPage()).toBe(1);
    });

    it('setProjectScoresPage / nextProjectScoresPage / prevProjectScoresPage move within bounds', () => {
      store.setProjectScoresPage(1);
      store.nextProjectScoresPage();
      expect(store.projectScoresCurrentPage()).toBe(1);
      store.prevProjectScoresPage();
      expect(store.projectScoresCurrentPage()).toBe(1);
    });
  });

  describe('selectBonusOption', () => {
    it('returns early for Internal projects choosing a non-approved option', async () => {
      mockProjectsService.projects.set([makeProject({ id: 'p-1', type: 'Internal' })]);
      await store.load('pi-1');
      await store.selectBonusOption('p-1', 'Client');
      expect(mockProjectsService.updateBonusEligibility).not.toHaveBeenCalled();
    });

    it('updates bonusEligible on projects and allAvailableProjects on success', async () => {
      mockProjectsService.projects.set([makeProject({ id: 'p-1', type: 'External' })]);
      mockProjectsService.getAllProjects.mockResolvedValue([makeProject({ id: 'p-1' })]);
      await store.load('pi-1');
      mockProjectsService.projects.set([
        makeProject({ id: 'p-1', type: 'External', bonusEligibility: 'Client Approved' }),
      ]);
      await store.selectBonusOption('p-1', 'Client Approved');
      expect(mockProjectsService.updateBonusEligibility).toHaveBeenCalledWith(
        'p-1',
        'Client Approved',
      );
      expect(store.projects().find((p) => p.id === 'p-1')?.bonusEligible).toBe('Client Approved');
    });

    it('does nothing further when the updated project cannot be found', async () => {
      mockProjectsService.projects.set([makeProject({ id: 'p-1', type: 'External' })]);
      await store.load('pi-1');
      mockProjectsService.projects.set([]);
      await expect(store.selectBonusOption('p-1', 'Client Approved')).resolves.toBeUndefined();
    });
  });

  describe('finalizeProject', () => {
    it('does nothing when piId is null', async () => {
      await store.finalizeProject('p-1');
      expect(mockPiService.computeTargetAchievement).not.toHaveBeenCalled();
    });

    it('computes the target achievement and reloads data', async () => {
      await store.load('pi-1');
      await store.finalizeProject('p-1');
      expect(mockPiService.computeTargetAchievement).toHaveBeenCalledWith('p-1', 'pi-1');
      expect(mockToast.success).toHaveBeenCalledWith('Project score computed successfully.');
    });
  });

  describe('finalizeAll', () => {
    it('does nothing when piId is null', async () => {
      await store.finalizeAll();
      expect(mockPiService.computePiTargetAchievement).not.toHaveBeenCalled();
    });

    it('computes target achievement for all projects and reloads data', async () => {
      await store.load('pi-1');
      await store.finalizeAll();
      expect(mockPiService.computePiTargetAchievement).toHaveBeenCalledWith('pi-1');
      expect(mockToast.success).toHaveBeenCalledWith(
        'Project scores computed successfully for all projects.',
      );
    });
  });

  describe('exportTargetAchievement', () => {
    it('does nothing when piId is null', async () => {
      await store.exportTargetAchievement();
      expect(mockPiService.getPiTargetAchievementExportData).not.toHaveBeenCalled();
    });

    it('does nothing when the PI status is not COMPLETED', async () => {
      await store.load('pi-1');
      await store.exportTargetAchievement();
      expect(mockPiService.getPiTargetAchievementExportData).not.toHaveBeenCalled();
    });

    it('downloads the export file when the PI is COMPLETED', async () => {
      mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), status: 'COMPLETED' });
      mockPiService.getPiTargetAchievementExportData.mockResolvedValue({
        metrics: [{ name: 'Quality' }],
        piPeriod: { code: 'PI-25.1' },
        scoringFramework: { name: 'Standard' },
        generatedAt: '2025-04-01',
        generatedBy: 'Kofi',
        projectAchievements: [
          {
            project: { name: 'Alpha' },
            metricScores: [{ metricName: 'Quality', achievedScore: 90 }],
            targetAchievementScore: 88,
            calculationDate: '2025-04-01',
          },
        ],
      });
      await store.load('pi-1');
      expect(store.isExporting()).toBe(false);
      await store.exportTargetAchievement();
      expect(mockExcelService.downloadExport).toHaveBeenCalled();
      expect(store.isExporting()).toBe(false);
    });

    it('resets isExporting even if the export call throws', async () => {
      mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), status: 'COMPLETED' });
      mockPiService.getPiTargetAchievementExportData.mockRejectedValue(new Error('failed'));
      await store.load('pi-1');
      await expect(store.exportTargetAchievement()).rejects.toThrow('failed');
      expect(store.isExporting()).toBe(false);
    });
  });

  describe('upload/add modals', () => {
    it('openUploadModal / closeUploadModal toggle showUploadModal', () => {
      store.openUploadModal();
      expect(store.showUploadModal()).toBe(true);
      store.closeUploadModal();
      expect(store.showUploadModal()).toBe(false);
    });

    it('openAddScoresModal pre-fills scores and fetches linked sonar projects', async () => {
      mockPiService.getProjectScores.mockResolvedValue({
        projectScores: [
          {
            project: { id: 'p-1', name: 'Alpha' },
            targetAchievement: 80,
            metricScores: [{ achievedScore: 75 }],
          },
        ],
        metricColumns: ['Quality'],
      });
      mockSonarProjectsService.fetchLinkedByProject.mockResolvedValue([{ id: 'sp-1' }]);
      await store.load('pi-1');
      await store.openAddScoresModal('p-1');
      expect(store.showAddScoresModal()).toBe(true);
      expect(store.selectedProjectId()).toBe('p-1');
      expect(store.linkedSonarProjects()).toEqual([{ id: 'sp-1' }]);
    });

    it('closeAddScoresModal resets the project scores form', async () => {
      await store.openAddScoresModal('p-1');
      store.closeAddScoresModal();
      expect(store.showAddScoresModal()).toBe(false);
      expect(store.selectedProjectId()).toBeNull();
      expect(store.metricScoresMap()).toEqual({});
    });

    it('openAddProjectModal seeds selectedProjectIds from current projects', async () => {
      mockProjectsService.projects.set([makeProject({ id: 'p-1' })]);
      await store.load('pi-1');
      store.openAddProjectModal();
      expect(store.showAddProjectModal()).toBe(true);
      expect(store.selectedProjectIds()).toEqual(['p-1']);
    });

    it('openAddProjectModal fetches the org-wide project catalog on demand', async () => {
      await store.load('pi-1');
      expect(mockProjectsService.getAllProjects).not.toHaveBeenCalled();
      await store.openAddProjectModal();
      expect(mockProjectsService.getAllProjects).toHaveBeenCalledTimes(1);
    });

    it('openAddProjectModal does not refetch the catalog on a second open', async () => {
      mockProjectsService.getAllProjects.mockResolvedValue([makeProject({ id: 'p-1' })]);
      await store.load('pi-1');
      await store.openAddProjectModal();
      store.closeAddProjectModal();
      await store.openAddProjectModal();
      expect(mockProjectsService.getAllProjects).toHaveBeenCalledTimes(1);
    });

    it('closeAddProjectModal resets selection state', () => {
      store.openAddProjectModal();
      store.closeAddProjectModal();
      expect(store.showAddProjectModal()).toBe(false);
      expect(store.selectedProjectIds()).toEqual([]);
      expect(store.addProjectDropdownOpen()).toBe(false);
    });

    it('setProjectSearchQuery updates the query and filters available projects', async () => {
      mockProjectsService.getAllProjects.mockResolvedValue([
        makeProject({
          id: 'p-1',
          name: 'Alpha',
          type: 'Internal',
          bonusEligibility: 'Internal Approved',
        }),
        makeProject({
          id: 'p-2',
          name: 'Beta',
          type: 'Internal',
          bonusEligibility: 'Internal Approved',
        }),
      ]);
      await store.load('pi-1');
      await store.openAddProjectModal();
      store.setProjectSearchQuery('alp');
      expect(store.filteredAvailableProjects().map((p) => p.id)).toEqual(['p-1']);
    });

    it('excludes Client and Client Non-Billable projects from filteredAvailableProjects', async () => {
      mockProjectsService.getAllProjects.mockResolvedValue([
        makeProject({ id: 'p-1', type: 'Internal', bonusEligibility: 'Internal Approved' }),
        makeProject({ id: 'p-2', type: 'Internal', bonusEligibility: 'Client' }),
        makeProject({ id: 'p-3', type: 'Internal', bonusEligibility: 'Client Non-Billable' }),
      ]);
      await store.load('pi-1');
      await store.openAddProjectModal();
      expect(store.filteredAvailableProjects().map((p) => p.id)).toEqual(['p-1']);
    });

    it('excludes External (client) projects from filteredAvailableProjects', async () => {
      mockProjectsService.getAllProjects.mockResolvedValue([
        makeProject({ id: 'p-1', type: 'Internal', bonusEligibility: 'Internal Approved' }),
        makeProject({ id: 'p-2', type: 'External', bonusEligibility: 'Internal Approved' }),
      ]);
      await store.load('pi-1');
      await store.openAddProjectModal();
      expect(store.filteredAvailableProjects().map((p) => p.id)).toEqual(['p-1']);
    });
  });

  describe('project selection helpers', () => {
    it('toggleProjectSelection adds and removes ids', () => {
      store.toggleProjectSelection('p-1');
      expect(store.selectedProjectIds()).toContain('p-1');
      store.toggleProjectSelection('p-1');
      expect(store.selectedProjectIds()).not.toContain('p-1');
    });

    it('removeSelectedProject removes only the given id', () => {
      store.toggleProjectSelection('p-1');
      store.toggleProjectSelection('p-2');
      store.removeSelectedProject('p-1');
      expect(store.selectedProjectIds()).toEqual(['p-2']);
    });

    it('newlySelectedProjectCount / addProjectTriggerLabel reflect unassigned selections', async () => {
      mockProjectsService.projects.set([makeProject({ id: 'p-1' })]);
      await store.load('pi-1');
      store.toggleProjectSelection('p-1');
      store.toggleProjectSelection('p-2');
      expect(store.newlySelectedProjectCount()).toBe(1);
      expect(store.addProjectTriggerLabel()).toBe('1 project selected');
    });

    it('addProjectTriggerLabel pluralizes for multiple selections', () => {
      store.toggleProjectSelection('p-1');
      store.toggleProjectSelection('p-2');
      expect(store.addProjectTriggerLabel()).toBe('2 projects selected');
    });

    it('addProjectTriggerLabel returns default text when nothing new is selected', () => {
      expect(store.addProjectTriggerLabel()).toBe('Select projects');
    });
  });

  describe('confirmAddProjects', () => {
    it('assigns only newly selected projects and closes the modal', async () => {
      mockProjectsService.projects.set([makeProject({ id: 'p-1' })]);
      await store.load('pi-1');
      store.toggleProjectSelection('p-1');
      store.toggleProjectSelection('p-2');
      await store.confirmAddProjects();
      expect(mockPiService.assignProjects).toHaveBeenCalledWith('pi-1', ['p-2']);
      expect(store.showAddProjectModal()).toBe(false);
      expect(store.selectedProjectIds()).toEqual([]);
    });

    it('does not call assignProjects when there are no new ids', async () => {
      await store.load('pi-1');
      await store.confirmAddProjects();
      expect(mockPiService.assignProjects).not.toHaveBeenCalled();
    });

    it('swallows errors thrown by assignProjects', async () => {
      mockPiService.assignProjects.mockRejectedValue(new Error('network error'));
      await store.load('pi-1');
      store.toggleProjectSelection('new-project');
      await expect(store.confirmAddProjects()).resolves.toBeUndefined();
      expect(store.showAddProjectModal()).toBe(false);
    });

    it('blocks Client and Client Non-Billable projects with a validation message', async () => {
      mockProjectsService.getAllProjects.mockResolvedValue([
        makeProject({ id: 'p-1', bonusEligibility: 'Client' }),
        makeProject({ id: 'p-2', bonusEligibility: 'Internal Approved' }),
      ]);
      await store.load('pi-1');
      await store.openAddProjectModal();
      store.toggleProjectSelection('p-1');
      store.toggleProjectSelection('p-2');
      await store.confirmAddProjects();
      expect(mockPiService.assignProjects).toHaveBeenCalledWith('pi-1', ['p-2']);
      expect(mockToast.error).toHaveBeenCalledWith(
        'Only internal projects can be assigned to a PI period.',
      );
    });
  });

  describe('toggleAddProjectDropdown', () => {
    it('toggles addProjectDropdownOpen', () => {
      store.toggleAddProjectDropdown();
      expect(store.addProjectDropdownOpen()).toBe(true);
      store.toggleAddProjectDropdown();
      expect(store.addProjectDropdownOpen()).toBe(false);
    });
  });

  describe('onScoreInput', () => {
    it('strips percent signs and validates the score', () => {
      store.onScoreInput('m-1', '85%');
      expect(store.metricScoresMap()['m-1']).toBe('85');
      expect(store.metricScoreErrors()['m-1']).toBe('');
    });

    it('records a validation error for out-of-range scores', () => {
      store.onScoreInput('m-1', '150');
      expect(store.metricScoreErrors()['m-1']).toBe('Score must not exceed 100');
      expect(store.hasScoreErrors()).toBe(true);
    });

    it('hasScoreInput reflects non-empty entries', () => {
      expect(store.hasScoreInput()).toBe(false);
      store.onScoreInput('m-1', '10');
      expect(store.hasScoreInput()).toBe(true);
    });
  });

  describe('confirmAddScores', () => {
    it('does nothing when there are score errors', async () => {
      store.onScoreInput('m-1', 'abc');
      await store.confirmAddScores();
      expect(mockPiService.submitProjectMetricScores).not.toHaveBeenCalled();
    });

    it('submits scores for the selected project and reloads data', async () => {
      await store.load('pi-1');
      await store.openAddScoresModal('p-1');
      store.onScoreInput('m-1', '80');
      store.onScoreInput('m-2', '90');
      await store.confirmAddScores();
      expect(mockPiService.submitProjectMetricScores).toHaveBeenCalledWith('pi-1', 'p-1', [
        { metricId: 'm-1', achievedScore: 80 },
        { metricId: 'm-2', achievedScore: 90 },
      ]);
      expect(mockToast.success).toHaveBeenCalledWith('Project scores saved successfully.');
      expect(store.showAddScoresModal()).toBe(false);
    });

    it('closes the modal without submitting when there is no selected project', async () => {
      await store.confirmAddScores();
      expect(mockPiService.submitProjectMetricScores).not.toHaveBeenCalled();
      expect(store.showAddScoresModal()).toBe(false);
    });
  });

  describe('manage columns', () => {
    it('toggleManageColumns flips showManageColumns', () => {
      store.toggleManageColumns();
      expect(store.showManageColumns()).toBe(true);
    });

    it('applyColumns sets visible and draft columns and closes the panel', () => {
      store.applyColumns(['Quality']);
      expect(store.visibleMetricColumns()).toEqual(['Quality']);
      expect(store.draftMetricColumns()).toEqual(['Quality']);
      expect(store.showManageColumns()).toBe(false);
    });

    it('toggleAllMetrics clears all columns then re-selects them', async () => {
      mockPiService.getProjectScores.mockResolvedValue({
        projectScores: [],
        metricColumns: ['Quality'],
      });
      await store.load('pi-1');
      expect(store.isAllMetricColumnsSelected()).toBe(true);
      store.toggleAllMetrics();
      expect(store.draftMetricColumns()).toEqual([]);
      store.toggleAllMetrics();
      expect(store.draftMetricColumns().length).toBeGreaterThan(0);
      expect(store.isAllMetricColumnsSelected()).toBe(true);
    });

    it('toggleMetricColumn adds and removes an individual column', () => {
      store.toggleMetricColumn('Quality');
      expect(store.draftMetricColumns()).toContain('Quality');
      store.toggleMetricColumn('Quality');
      expect(store.draftMetricColumns()).not.toContain('Quality');
    });

    it('clearMetricColumns empties the draft selection', () => {
      store.toggleMetricColumn('Quality');
      store.clearMetricColumns();
      expect(store.draftMetricColumns()).toEqual([]);
    });

    it('selectedMetricCount reflects the number of draft columns', () => {
      store.toggleMetricColumn('Quality');
      store.toggleMetricColumn('Delivery');
      expect(store.selectedMetricCount()).toBe(2);
    });
  });

  describe('navigateToObjectiveScores', () => {
    it('navigates to the objective-scores route with the projectId, projectName, and tab query params', async () => {
      const router = TestBed.inject(Router);
      const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
      mockProjectsService.projects.set([makeProject({ id: 'p-1', name: 'Project Alpha' })]);
      await store.load('pi-1');
      store.navigateToObjectiveScores('p-1');
      expect(navigateSpy).toHaveBeenCalledWith(['/pi', 'pi-1', 'objective-scores'], {
        queryParams: { projectId: 'p-1', projectName: 'Project Alpha', tab: store.activeTab() },
      });
    });
  });

  describe('upload dropdown', () => {
    it('toggleUploadDropdown flips uploadDropdownOpen', () => {
      store.toggleUploadDropdown();
      expect(store.uploadDropdownOpen()).toBe(true);
      store.closeUploadDropdown();
      expect(store.uploadDropdownOpen()).toBe(false);
    });

    it('closeAllDropdowns resets all dropdown-related state', () => {
      store.toggleUploadDropdown();
      store.toggleAddProjectDropdown();
      store.toggleManageColumns();
      store.setProjectOpenMenuId('p-1');
      store.openBonusDropdown('p-1', { top: 0, bottom: null, left: 0 });
      store.closeAllDropdowns();
      expect(store.uploadDropdownOpen()).toBe(false);
      expect(store.addProjectDropdownOpen()).toBe(false);
      expect(store.showManageColumns()).toBe(false);
      expect(store.projectOpenMenuId()).toBeNull();
      expect(store.openBonusDropdownId()).toBeNull();
    });
  });

  describe('openBonusDropdown', () => {
    it('opens the dropdown for a project and closes it on repeat toggle', () => {
      store.openBonusDropdown('p-1', { top: 10, bottom: null, left: 5 });
      expect(store.openBonusDropdownId()).toBe('p-1');
      expect(store.bonusDropdownPos()).toEqual({ top: 10, bottom: null, left: 5 });
      store.openBonusDropdown('p-1', { top: 10, bottom: null, left: 5 });
      expect(store.openBonusDropdownId()).toBeNull();
    });
  });

  describe('score editing', () => {
    it('enterEditScores / cancelEditScores toggle isEditingScores and clear edits', () => {
      store.enterEditScores();
      expect(store.isEditingScores()).toBe(true);
      store.cancelEditScores();
      expect(store.isEditingScores()).toBe(false);
      expect(store.scoreEdits()).toEqual({});
    });

    it('onScoreEdit records a clean value and clears prior errors', () => {
      store.onScoreEdit('p-1', 'Quality', '150');
      expect(store.scoreEditErrors()['p-1']?.['Quality']).toBe('Score must not exceed 100');
      store.onScoreEdit('p-1', 'Quality', '80%');
      expect(store.scoreEdits()['p-1']?.['Quality']).toBe('80');
      expect(store.scoreEditErrors()['p-1']?.['Quality']).toBeUndefined();
    });

    describe('saveAllScores', () => {
      it('does nothing when piId is null', async () => {
        await store.saveAllScores();
        expect(mockPiService.submitProjectMetricScores).not.toHaveBeenCalled();
      });

      it('shows an error toast and aborts when there are score edit errors', async () => {
        await store.load('pi-1');
        store.onScoreEdit('p-1', 'Quality', '150');
        await store.saveAllScores();
        expect(mockToast.error).toHaveBeenCalledWith(
          'Please fix the highlighted errors before saving.',
        );
        expect(mockPiService.submitProjectMetricScores).not.toHaveBeenCalled();
      });

      it('exits edit mode without submitting when there are no edits', async () => {
        await store.load('pi-1');
        store.enterEditScores();
        await store.saveAllScores();
        expect(mockPiService.submitProjectMetricScores).not.toHaveBeenCalled();
        expect(store.isEditingScores()).toBe(false);
      });

      it('submits edited scores per project and reloads data', async () => {
        await store.load('pi-1');
        store.onScoreEdit('p-1', 'Quality', '80');
        await store.saveAllScores();
        expect(mockPiService.submitProjectMetricScores).toHaveBeenCalledWith('pi-1', 'p-1', [
          { metricId: 'm-1', achievedScore: 80 },
        ]);
        expect(mockToast.success).toHaveBeenCalledWith('Project scores saved successfully.');
        expect(store.isEditingScores()).toBe(false);
        expect(store.isSavingScores()).toBe(false);
      });

      it('resets isSavingScores even when the submit call throws', async () => {
        mockPiService.submitProjectMetricScores.mockRejectedValue(new Error('boom'));
        await store.load('pi-1');
        store.onScoreEdit('p-1', 'Quality', '80');
        await expect(store.saveAllScores()).rejects.toThrow('boom');
        expect(store.isSavingScores()).toBe(false);
      });
    });
  });

  describe('template downloads', () => {
    it('downloadProjectScoresTemplate only includes Internal Approved projects', async () => {
      mockProjectsService.projects.set([
        makeProject({ id: 'p-1', bonusEligibility: 'Internal Approved' }),
        makeProject({ id: 'p-2', bonusEligibility: 'Client' }),
      ]);
      await store.load('pi-1');
      store.downloadProjectScoresTemplate();
      expect(mockExcelService.downloadTemplate).toHaveBeenCalledWith(
        'project-scores-template.xlsx',
        ['Project ID', 'Project Name', 'Quality', 'Delivery'],
        [['p-1', 'Project Alpha', '', '']],
      );
      expect(store.uploadDropdownOpen()).toBe(false);
    });

    it('downloadProjectScoresTemplate excludes Stakeholders Satisfaction', async () => {
      mockPiService.getById.mockResolvedValue({
        ...makeDetailedPi(),
        scoringFramework: {
          id: 'fw-1',
          name: 'Standard',
          totalWeight: 100,
          metricConfigurations: [
            { id: 'mc-1', weight: 0.5, metric: { id: 'm-1', name: 'Quality', isActive: true } },
            {
              id: 'mc-2',
              weight: 0.5,
              metric: { id: 'm-2', name: 'Stakeholders Satisfaction', isActive: true },
            },
          ],
        },
      });
      mockProjectsService.projects.set([
        makeProject({ id: 'p-1', bonusEligibility: 'Internal Approved' }),
      ]);
      await store.load('pi-1');
      store.downloadProjectScoresTemplate();
      expect(mockExcelService.downloadTemplate).toHaveBeenCalledWith(
        'project-scores-template.xlsx',
        ['Project ID', 'Project Name', 'Quality'],
        [['p-1', 'Project Alpha', '']],
      );
    });

    it('downloadPiObjectivesTemplate only includes Internal Approved projects', async () => {
      mockProjectsService.projects.set([
        makeProject({ id: 'p-1', bonusEligibility: 'Internal Approved' }),
      ]);
      await store.load('pi-1');
      store.downloadPiObjectivesTemplate();
      expect(mockExcelService.downloadTemplate).toHaveBeenCalledWith(
        'pi-objectives-template.xlsx',
        [
          'Project ID',
          'Project Name',
          'Title',
          'Description',
          'Business Value',
          'Business Value Rank',
          'Objective Score',
        ],
        [['p-1', 'Project Alpha', '', '', '', '', '']],
      );
    });
  });

  describe('openUploadScores / closeUploadScores / clearUploadPreview', () => {
    it('openUploadScores resets upload state and sets the type', () => {
      store.openUploadScores('project-scores');
      expect(store.uploadScoresType()).toBe('project-scores');
      expect(store.uploadDropdownOpen()).toBe(false);
    });

    it('closeUploadScores clears the upload type and preview data', () => {
      store.openUploadScores('pi-objectives');
      store.closeUploadScores();
      expect(store.uploadScoresType()).toBeNull();
      expect(store.uploadFileName()).toBeNull();
    });

    it('clearUploadPreview clears row-level state without touching the type', () => {
      store.openUploadScores('project-scores');
      store.clearUploadPreview();
      expect(store.uploadScoresType()).toBe('project-scores');
      expect(store.uploadPreviewRows()).toEqual([]);
    });
  });

  describe('handleUploadFile', () => {
    it('sets a parse error when the file cannot be parsed', async () => {
      mockExcelService.parseFile.mockRejectedValue(new Error('corrupt'));
      await store.handleUploadFile(new File([''], 'bad.xlsx'));
      expect(store.uploadParseError()).toBe(
        'Failed to parse file. Please use the provided template.',
      );
    });

    it('sets an error when the file has no data rows', async () => {
      mockExcelService.parseFile.mockResolvedValue([]);
      await store.handleUploadFile(new File([''], 'empty.xlsx'));
      expect(store.uploadParseError()).toBe('The file is empty or has no data rows.');
    });

    it('stores the preview snapshot and navigates to the upload-preview route', async () => {
      const router = TestBed.inject(Router);
      const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
      mockExcelService.parseFile.mockResolvedValue([{ 'Project ID': 'p-1', Quality: '80' }]);
      await store.load('pi-1');
      store.openUploadScores('project-scores');
      await store.handleUploadFile(new File([''], 'scores.xlsx'));
      expect(mockUploadPreviewState.set).toHaveBeenCalled();
      expect(navigateSpy).toHaveBeenCalledWith(['/pi', 'pi-1', 'upload-preview']);
    });
  });

  describe('submitUploadedScores', () => {
    it('does nothing when there is no piId, type, or rows', async () => {
      await store.submitUploadedScores();
      expect(mockPiService.submitBatchProjectMetricScores).not.toHaveBeenCalled();
    });

    it('flags client-side validation errors for invalid project-scores rows', async () => {
      await store.load('pi-1');
      store.openUploadScores('project-scores');
      patchState(unprotected(store), {
        uploadPreviewRows: [{ 'Project ID': 'p-1', Quality: 'not-a-number' }],
      });
      await store.submitUploadedScores();
      expect(store.uploadRowErrors()).not.toBeNull();
      expect(mockPiService.submitBatchProjectMetricScores).not.toHaveBeenCalled();
    });

    it('submits valid project-scores rows and reloads data on success', async () => {
      mockPiService.submitBatchProjectMetricScores.mockResolvedValue({
        saved: [{}],
        rowErrors: [],
      });
      await store.load('pi-1');
      store.openUploadScores('project-scores');
      patchState(unprotected(store), {
        uploadPreviewRows: [{ 'Project ID': 'p-1', Quality: '80' }],
        uploadFileName: 'scores.xlsx',
      });
      await store.submitUploadedScores();
      expect(mockPiService.submitBatchProjectMetricScores).toHaveBeenCalledWith(
        'pi-1',
        expect.any(Array),
        { fileName: 'scores.xlsx' },
        undefined,
      );
      expect(mockToast.success).toHaveBeenCalledWith('Project scores submitted successfully.');
      expect(store.uploadScoresType()).toBeNull();
    });

    it('flags client-side validation errors for invalid pi-objectives rows', async () => {
      await store.load('pi-1');
      store.openUploadScores('pi-objectives');
      patchState(unprotected(store), {
        uploadPreviewRows: [
          { 'Project ID': 'p-1', 'Business Value Rank': '0', 'Objective Score': '50' },
        ],
      });
      await store.submitUploadedScores();
      expect(store.uploadRowErrors()).not.toBeNull();
      expect(mockPiService.submitBatchProjectPiObjectiveScores).not.toHaveBeenCalled();
    });

    it('submits valid pi-objectives rows and reports partial row errors from the API', async () => {
      mockPiService.submitBatchProjectPiObjectiveScores.mockResolvedValue({
        saved: [],
        rowErrors: [{ rowIndex: 0, messages: ['duplicate row'] }],
      });
      await store.load('pi-1');
      store.openUploadScores('pi-objectives');
      patchState(unprotected(store), {
        uploadPreviewRows: [
          { 'Project ID': 'p-1', 'Business Value Rank': '5', 'Objective Score': '50' },
        ],
      });
      await store.submitUploadedScores();
      expect(store.uploadRowErrors()?.[0]).toEqual(['duplicate row']);
      expect(store.uploadSavedCount()).toBe(0);
    });
  });

  describe('confirmDuplicateUpload', () => {
    it('does nothing when there is no piId, type, or rows', async () => {
      await store.confirmDuplicateUpload();
      expect(mockPiService.submitBatchProjectMetricScores).not.toHaveBeenCalled();
    });

    it('force-submits project-scores rows, skipping previously errored indices', async () => {
      mockPiService.submitBatchProjectMetricScores.mockResolvedValue({
        saved: [{}],
        rowErrors: [],
      });
      await store.load('pi-1');
      store.openUploadScores('project-scores');
      patchState(unprotected(store), {
        uploadPreviewRows: [{ 'Project ID': 'p-1', Quality: '80' }],
        uploadFileName: 'scores.xlsx',
      });
      await store.confirmDuplicateUpload();
      expect(mockPiService.submitBatchProjectMetricScores).toHaveBeenCalledWith(
        'pi-1',
        expect.any(Array),
        { fileName: 'scores.xlsx' },
        true,
      );
    });

    it('force-submits pi-objectives rows', async () => {
      mockPiService.submitBatchProjectPiObjectiveScores.mockResolvedValue({
        saved: [{}],
        rowErrors: [],
      });
      await store.load('pi-1');
      store.openUploadScores('pi-objectives');
      patchState(unprotected(store), {
        uploadPreviewRows: [
          { 'Project ID': 'p-1', 'Business Value': '5', 'Objective Score': '50' },
        ],
      });
      await store.confirmDuplicateUpload();
      expect(mockPiService.submitBatchProjectPiObjectiveScores).toHaveBeenCalled();
    });
  });

  describe('submitValidRowsOnly', () => {
    it('does nothing when there is no piId or rows', async () => {
      await store.submitValidRowsOnly();
      expect(mockPiService.submitBatchProjectMetricScores).not.toHaveBeenCalled();
    });

    it('submits only the valid project-scores rows', async () => {
      mockPiService.submitBatchProjectMetricScores.mockResolvedValue({
        saved: [{}],
        rowErrors: [],
      });
      await store.load('pi-1');
      store.openUploadScores('project-scores');
      patchState(unprotected(store), {
        uploadPreviewRows: [{ 'Project ID': 'p-1', Quality: '80' }],
      });
      await store.submitValidRowsOnly();
      expect(mockPiService.submitBatchProjectMetricScores).toHaveBeenCalled();
    });

    it('submits only the valid pi-objectives rows', async () => {
      mockPiService.submitBatchProjectPiObjectiveScores.mockResolvedValue({
        saved: [{}],
        rowErrors: [],
      });
      await store.load('pi-1');
      store.openUploadScores('pi-objectives');
      patchState(unprotected(store), {
        uploadPreviewRows: [
          { 'Project ID': 'p-1', 'Business Value': '5', 'Objective Score': '50' },
        ],
      });
      await store.submitValidRowsOnly();
      expect(mockPiService.submitBatchProjectPiObjectiveScores).toHaveBeenCalled();
    });
  });

  describe('dismissValidationChoice / cancelDuplicateUpload', () => {
    it('dismissValidationChoice clears uploadValidRowCount', async () => {
      await store.load('pi-1');
      store.openUploadScores('project-scores');
      patchState(unprotected(store), {
        uploadPreviewRows: [{ 'Project ID': 'p-1', Quality: 'not-a-number' }],
      });
      await store.submitUploadedScores();
      expect(store.uploadValidRowCount()).not.toBeNull();
      store.dismissValidationChoice();
      expect(store.uploadValidRowCount()).toBeNull();
    });

    it('cancelDuplicateUpload clears duplicateFileUploadError', () => {
      store.cancelDuplicateUpload();
      expect(store.duplicateFileUploadError()).toBeNull();
    });
  });

  describe('assignedProjectIds / selectedProjects computeds', () => {
    it('selectedProjects excludes already-assigned projects', async () => {
      mockProjectsService.projects.set([makeProject({ id: 'p-1' })]);
      mockProjectsService.getAllProjects.mockResolvedValue([
        makeProject({
          id: 'p-1',
          name: 'Alpha',
          type: 'Internal',
          bonusEligibility: 'Internal Approved',
        }),
        makeProject({
          id: 'p-2',
          name: 'Beta',
          type: 'Internal',
          bonusEligibility: 'Internal Approved',
        }),
      ]);
      await store.load('pi-1');
      await store.openAddProjectModal();
      store.toggleProjectSelection('p-1');
      store.toggleProjectSelection('p-2');
      expect(store.selectedProjects().map((p) => p.id)).toEqual(['p-2']);
      expect(store.assignedProjectIds().has('p-1')).toBe(true);
    });
  });
});
