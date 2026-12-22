import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { patchState } from '@ngrx/signals';
import { unprotected } from '@ngrx/signals/testing';
import { NO_FRAMEWORK_FILTER, PiDetailStore } from './pi-detail.store';
import {
  FrameworkAssignmentRefusedError,
  FrameworkChangeBlockedError,
  PiService,
} from '@core/services/pi/pi.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { ArmServicesService } from '@core/services/resources/arm-services.service';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ToastService } from '@core/services/toast/toast.service';
import { ExcelService } from '@core/services/excel/excel.service';
import { ProjectScoresExportService } from '@core/services/project-scores-export/project-scores-export.service';
import { UploadPreviewStateService } from '@core/services/upload-preview-state.service';
import type { Pi } from '@core/types/pi.types';
import { Project } from '@core/types/project.types';

const makeDetailedPi = (): Pi => ({
  id: 'pi-1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'ONGOING',
  scoringFrameworks: [{ id: 'fw-1', name: 'Standard', projectCount: 0, isActive: true }],
});

const makeFrameworkMetrics = (
  metrics: { id: string; name: string; weight: number }[] = [
    { id: 'm-1', name: 'Quality', weight: 0.5 },
    { id: 'm-2', name: 'Delivery', weight: 0.5 },
  ],
) => metrics.map((m) => ({ ...m, configId: `mc-${m.id}` }));

const makeProject = (overrides: Partial<Project> = {}): Project => ({
  id: 'p-1',
  name: 'Project Alpha',
  type: 'External',
  status: 'Active',
  ...overrides,
});

describe('PiDetailStore', () => {
  let store: InstanceType<typeof PiDetailStore>;
  let mockPiService: {
    loading: ReturnType<typeof signal<boolean>>;
    getById: ReturnType<typeof vi.fn>;
    getProjectScoresForFrameworks: ReturnType<typeof vi.fn>;
    syncOperationalStability: ReturnType<typeof vi.fn>;
    getStabilityMetrics: ReturnType<typeof vi.fn>;
    syncProjectOperationalStability: ReturnType<typeof vi.fn>;
    unassignProjects: ReturnType<typeof vi.fn>;
    assignProjects: ReturnType<typeof vi.fn>;
    assignFrameworkToProjects: ReturnType<typeof vi.fn>;
    addFrameworks: ReturnType<typeof vi.fn>;
    removeFramework: ReturnType<typeof vi.fn>;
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
  };
  let mockFrameworksService: { getMetrics: ReturnType<typeof vi.fn> };
  let mockToast: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
    info: ReturnType<typeof vi.fn>;
  };
  let mockSonarProjectsService: { fetchLinkedByProject: ReturnType<typeof vi.fn> };
  let mockArmServicesService: { fetchDashboardLinks: ReturnType<typeof vi.fn> };
  let mockExcelService: {
    downloadTemplate: ReturnType<typeof vi.fn>;
    downloadExport: ReturnType<typeof vi.fn>;
    parseFile: ReturnType<typeof vi.fn>;
  };
  let mockExportService: {
    exportAsExcel: ReturnType<typeof vi.fn>;
    exportAsPdf: ReturnType<typeof vi.fn>;
  };
  let mockUploadPreviewState: { set: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockPiService = {
      loading: signal(false),
      getById: vi.fn().mockResolvedValue(makeDetailedPi()),
      getProjectScoresForFrameworks: vi
        .fn()
        .mockResolvedValue({ projectScores: [], metricColumns: [] }),
      unassignProjects: vi.fn().mockResolvedValue(undefined),
      addFrameworks: vi.fn().mockResolvedValue(undefined),
      syncOperationalStability: vi.fn().mockResolvedValue([]),
      getStabilityMetrics: vi.fn().mockResolvedValue([]),
      syncProjectOperationalStability: vi.fn(),
      removeFramework: vi.fn().mockResolvedValue(undefined),
      assignProjects: vi.fn().mockResolvedValue(undefined),
      assignFrameworkToProjects: vi.fn().mockResolvedValue(undefined),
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
    };
    mockFrameworksService = { getMetrics: vi.fn().mockResolvedValue(makeFrameworkMetrics()) };
    mockToast = { success: vi.fn(), error: vi.fn(), info: vi.fn() };
    mockSonarProjectsService = { fetchLinkedByProject: vi.fn().mockResolvedValue([]) };
    mockArmServicesService = { fetchDashboardLinks: vi.fn().mockResolvedValue([]) };
    mockExcelService = {
      downloadTemplate: vi.fn(),
      downloadExport: vi.fn(),
      parseFile: vi.fn().mockResolvedValue([]),
    };
    mockExportService = {
      exportAsExcel: vi.fn().mockResolvedValue(undefined),
      exportAsPdf: vi.fn(),
    };
    mockUploadPreviewState = { set: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        PiDetailStore,
        provideRouter([]),
        { provide: PiService, useValue: mockPiService },
        { provide: ProjectsService, useValue: mockProjectsService },
        { provide: ScoringFrameworksService, useValue: mockFrameworksService },
        { provide: ToastService, useValue: mockToast },
        { provide: SonarProjectsService, useValue: mockSonarProjectsService },
        { provide: ArmServicesService, useValue: mockArmServicesService },
        { provide: ExcelService, useValue: mockExcelService },
        { provide: ProjectScoresExportService, useValue: mockExportService },
        { provide: UploadPreviewStateService, useValue: mockUploadPreviewState },
      ],
    });
    store = TestBed.inject(PiDetailStore);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  beforeEach(() => localStorage.clear());

  afterEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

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

    it('loads the metrics of the PI frameworks', async () => {
      await store.load('pi-1');
      expect(store.metricsWithWeights().length).toBe(2);
      expect(store.metricsWithWeights()[0].name).toBe('Quality');
      expect(store.metricsWithWeights()[0].weight).toBe(0.5);
      expect(mockFrameworksService.getMetrics).toHaveBeenCalledWith('fw-1', true);
    });

    it('computes piPeriod from start and end dates', async () => {
      await store.load('pi-1');
      expect(store.piPeriod()).toContain('Jan');
      expect(store.piPeriod()).toContain('Mar');
    });

    it('maps project scores from the service', async () => {
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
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
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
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

  describe('frameworks of the PI', () => {
    const projects = [
      { id: 'p-1', name: 'Apollo', type: 'Internal' },
      { id: 'p-2', name: 'Borealis', type: 'External' },
    ];
    const two = [
      { id: 'fw-2', name: 'Advanced' },
      { id: 'fw-4', name: 'Extra' },
    ];

    beforeEach(async () => {
      await store.load('pi-1');
      patchState(unprotected(store), { projects });
    });

    const expectNoProjectHasAFramework = () => {
      expect(store.assignedFrameworkNames()).toEqual({});
      expect(store.assignedFrameworkIds()).toEqual({});
      expect(mockPiService.assignFrameworkToProjects).not.toHaveBeenCalled();
    };

    it('lists the frameworks the backend returns, with their project counts', async () => {
      mockPiService.getById.mockResolvedValue({
        ...makeDetailedPi(),
        scoringFrameworks: [
          { id: 'fw-1', name: 'Standard', projectCount: 2, isActive: true },
          { id: 'fw-2', name: 'Advanced', projectCount: 0, isActive: false },
        ],
      });

      await store.load('pi-1');

      expect(store.piFrameworks()).toEqual([
        { id: 'fw-1', name: 'Standard', projectCount: 2 },
        { id: 'fw-2', name: 'Advanced', projectCount: 0 },
      ]);
    });

    it('is empty when the PI has no frameworks', async () => {
      mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), scoringFrameworks: [] });

      await store.load('pi-1');

      expect(store.piFrameworks()).toEqual([]);
    });

    describe('assignFrameworksToPi', () => {
      it('adds the frameworks to the PI on the backend, then reloads it', async () => {
        mockPiService.getById.mockClear();

        await expect(store.assignFrameworksToPi(two)).resolves.toBe(true);

        expect(mockPiService.addFrameworks).toHaveBeenCalledWith('pi-1', ['fw-2', 'fw-4']);
        expect(mockPiService.getById).toHaveBeenCalledWith('pi-1');
        expect(mockToast.success).toHaveBeenCalledWith('2 scoring frameworks assigned to the PI.');
        expectNoProjectHasAFramework();
      });

      it('names the framework in the message when only one is added', async () => {
        await store.assignFrameworksToPi([two[0]]);

        expect(mockToast.success).toHaveBeenCalledWith('Advanced assigned to the PI.');
      });

      it('closes the assign dialog once the frameworks are added', async () => {
        store.openAssignPiFramework();

        await store.assignFrameworksToPi(two);

        expect(store.showAssignPiFramework()).toBe(false);
      });

      it('skips frameworks already on the PI and duplicates in the list', async () => {
        await store.assignFrameworksToPi([{ id: 'fw-1', name: 'Standard' }, two[0], two[0]]);

        expect(mockPiService.addFrameworks).toHaveBeenCalledWith('pi-1', ['fw-2']);
      });

      it('refuses when nothing new is chosen', async () => {
        await expect(store.assignFrameworksToPi([{ id: 'fw-1', name: 'Standard' }])).resolves.toBe(
          false,
        );
        await expect(store.assignFrameworksToPi([])).resolves.toBe(false);

        expect(mockPiService.addFrameworks).not.toHaveBeenCalled();
        expect(mockToast.error).toHaveBeenCalledWith(
          'These scoring frameworks are already assigned to the PI.',
        );
      });

      it('refuses before a PI is loaded', async () => {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
          providers: [
            PiDetailStore,
            provideRouter([]),
            { provide: PiService, useValue: mockPiService },
            { provide: ProjectsService, useValue: mockProjectsService },
            { provide: ScoringFrameworksService, useValue: mockFrameworksService },
            { provide: ToastService, useValue: mockToast },
            { provide: SonarProjectsService, useValue: mockSonarProjectsService },
            { provide: ArmServicesService, useValue: mockArmServicesService },
            { provide: ExcelService, useValue: mockExcelService },
            { provide: UploadPreviewStateService, useValue: mockUploadPreviewState },
          ],
        });
        const fresh = TestBed.inject(PiDetailStore);

        await expect(fresh.assignFrameworksToPi(two)).resolves.toBe(false);

        expect(mockPiService.addFrameworks).not.toHaveBeenCalled();
      });

      it('reports a backend failure and leaves the dialog open', async () => {
        mockPiService.addFrameworks.mockRejectedValue(new Error('nope'));
        store.openAssignPiFramework();

        await expect(store.assignFrameworksToPi(two)).resolves.toBe(false);

        expect(mockToast.error).toHaveBeenCalledWith(
          'Failed to assign the scoring frameworks to the PI. Please try again.',
        );
        expect(mockToast.success).not.toHaveBeenCalled();
        expect(store.showAssignPiFramework()).toBe(true);
      });
    });

    describe('removeFrameworkFromPi', () => {
      it('removes the framework on the backend, then reloads the PI', async () => {
        mockPiService.getById.mockClear();

        await store.removeFrameworkFromPi('fw-1');

        expect(mockPiService.removeFramework).toHaveBeenCalledWith('pi-1', 'fw-1');
        expect(mockPiService.getById).toHaveBeenCalledWith('pi-1');
        expect(mockToast.success).toHaveBeenCalledWith('Standard removed from the PI.');
      });

      it('refuses while a project uses the framework', async () => {
        mockPiService.getById.mockResolvedValue({
          ...makeDetailedPi(),
          scoringFrameworks: [{ id: 'fw-1', name: 'Standard', projectCount: 1, isActive: true }],
        });
        await store.load('pi-1');

        await store.removeFrameworkFromPi('fw-1');

        expect(mockPiService.removeFramework).not.toHaveBeenCalled();
        expect(mockToast.error).toHaveBeenCalledWith(
          'This scoring framework is used by projects, so it cannot be removed.',
        );
      });

      it('ignores a framework that is not on the PI', async () => {
        await store.removeFrameworkFromPi('fw-404');

        expect(mockPiService.removeFramework).not.toHaveBeenCalled();
        expect(mockToast.error).not.toHaveBeenCalled();
      });

      it('reports a backend failure and does not show a success message', async () => {
        mockPiService.removeFramework.mockRejectedValue(new Error('nope'));

        await store.removeFrameworkFromPi('fw-1');

        expect(mockToast.error).toHaveBeenCalledWith(
          'Failed to remove the scoring framework from the PI. Please try again.',
        );
        expect(mockToast.success).not.toHaveBeenCalled();
      });
    });
  });
  describe('assign scoring framework to a project', () => {
    const projectsOnPi = [
      makeProject({
        id: 'p-1',
        name: 'Apollo',
        type: 'Internal',
      }),
      makeProject({ id: 'p-2', name: 'Borealis' }),
      makeProject({ id: 'p-3', name: 'Cygnus' }),
    ];
    const frameworkNames: Record<string, string> = { 'fw-1': 'Standard', 'fw-2': 'Advanced' };

    beforeEach(() => {
      mockProjectsService.projects.set(projectsOnPi);
      // The backend remembers the assignment and returns it with the PI's projects.
      mockPiService.assignFrameworkToProjects.mockImplementation(
        (_piId: string, frameworkId: string, ids: string[]) => {
          mockProjectsService.projects.update((list) =>
            list.map((p) =>
              ids.includes(p.id)
                ? { ...p, framework: { id: frameworkId, name: frameworkNames[frameworkId] } }
                : p,
            ),
          );
          return Promise.resolve();
        },
      );
    });

    it('openAssignFramework / cancelAssignFramework set and clear the project', () => {
      store.openAssignFramework('p-1');
      expect(store.assignFrameworkProjectId()).toBe('p-1');
      store.cancelAssignFramework();
      expect(store.assignFrameworkProjectId()).toBeNull();
    });

    it('reads each project framework from the backend when the PI loads', async () => {
      mockProjectsService.projects.set([
        { ...projectsOnPi[0], framework: { id: 'fw-2', name: 'Advanced' } },
        projectsOnPi[1],
      ]);

      await store.load('pi-1');

      expect(store.assignedFrameworkNames()).toEqual({ 'p-1': 'Advanced' });
      expect(store.assignedFrameworkIds()).toEqual({ 'p-1': 'fw-2' });
    });

    it('stays on the same Projects page after assigning a framework', async () => {
      await store.load('pi-1');
      store.setProjectsPageSize(1);
      store.setProjectPage(2);
      store.openAssignFramework('p-2');

      await store.confirmAssignFramework('fw-2', 'Advanced');

      expect(store.projectCurrentPage()).toBe(2);
    });

    it('falls back to the last page when the current one no longer exists after a reload', async () => {
      await store.load('pi-1');
      store.setProjectsPageSize(1);
      store.setProjectPage(3);
      mockProjectsService.projects.set(projectsOnPi.slice(0, 2));
      store.openAssignFramework('p-1');

      await store.confirmAssignFramework('fw-2', 'Advanced');

      expect(store.projectCurrentPage()).toBe(2);
    });

    it('starts at page 1 when a PI is loaded', async () => {
      await store.load('pi-1');
      store.setProjectsPageSize(1);
      store.setProjectPage(3);
      await store.load('pi-1');
      expect(store.projectCurrentPage()).toBe(1);
    });

    it('does nothing when no PI is loaded', async () => {
      store.openAssignFramework('p-1');
      await expect(store.confirmAssignFramework('fw-1', 'Standard')).resolves.toBe(false);
      expect(mockPiService.assignFrameworkToProjects).not.toHaveBeenCalled();
    });

    it('does nothing when no project is waiting for a framework', async () => {
      await store.load('pi-1');
      await expect(store.confirmAssignFramework('fw-1', 'Standard')).resolves.toBe(false);
      expect(mockPiService.assignFrameworkToProjects).not.toHaveBeenCalled();
    });

    it('does nothing when no framework was chosen', async () => {
      await store.load('pi-1');
      store.openAssignFramework('p-1');
      await expect(store.confirmAssignFramework('', '')).resolves.toBe(false);
      expect(mockPiService.assignFrameworkToProjects).not.toHaveBeenCalled();
      expect(store.assignFrameworkProjectId()).toBe('p-1');
    });

    it('assigns the chosen framework on the backend, confirms and closes', async () => {
      await store.load('pi-1');
      store.openAssignFramework('p-1');

      await expect(store.confirmAssignFramework('fw-2', 'Advanced')).resolves.toBe(true);

      expect(mockPiService.assignFrameworkToProjects).toHaveBeenCalledWith(
        'pi-1',
        'fw-2',
        ['p-1'],
        false,
      );
      expect(mockToast.success).toHaveBeenCalledWith('Advanced assigned to Apollo.');
      expect(store.assignFrameworkProjectId()).toBeNull();
    });

    it('shows the framework the backend now reports, with its id', async () => {
      await store.load('pi-1');
      store.openAssignFramework('p-1');

      await store.confirmAssignFramework('fw-2', 'Advanced');

      expect(store.assignedFrameworkNames()).toEqual({ 'p-1': 'Advanced' });
      expect(store.assignedFrameworkIds()).toEqual({ 'p-1': 'fw-2' });
    });

    it('says the previous framework is no longer active when it is replaced', async () => {
      await store.load('pi-1');
      store.openAssignFramework('p-1');
      await store.confirmAssignFramework('fw-1', 'Standard');
      mockToast.success.mockClear();

      store.openAssignFramework('p-1');
      await store.confirmAssignFramework('fw-2', 'Advanced');

      expect(mockToast.success).toHaveBeenCalledWith(
        'Advanced assigned to Apollo. Standard is no longer active for this project.',
      );
    });

    it('keeps earlier assignments when another project is assigned', async () => {
      await store.load('pi-1');
      store.openAssignFramework('p-1');
      await store.confirmAssignFramework('fw-1', 'Standard');
      store.openAssignFramework('p-2');
      await store.confirmAssignFramework('fw-2', 'Advanced');

      expect(store.assignedFrameworkNames()).toEqual({ 'p-1': 'Standard', 'p-2': 'Advanced' });
    });

    it('reports a backend refusal, keeps the dialog open and records nothing', async () => {
      mockPiService.assignFrameworkToProjects.mockRejectedValue(new Error('nope'));
      await store.load('pi-1');
      store.openAssignFramework('p-1');

      await expect(store.confirmAssignFramework('fw-2', 'Advanced')).resolves.toBe(false);

      expect(mockToast.error).toHaveBeenCalledWith(
        'Failed to assign the scoring framework. Please try again.',
      );
      expect(mockToast.success).not.toHaveBeenCalled();
      expect(store.assignFrameworkProjectId()).toBe('p-1');
      expect(store.assignedFrameworkNames()).toEqual({});
    });

    describe('when scores were already submitted', () => {
      const SCORES_MESSAGE =
        'Cannot change framework for project 1 in PI period 7: scores have already been submitted';

      /** The backend refuses a change without force, and makes it with force (deleting the scores). */
      const refuseUnlessForced = (blockedIds: string[]) =>
        mockPiService.assignFrameworkToProjects.mockImplementation(
          (_piId: string, frameworkId: string, ids: string[], force?: boolean) => {
            if (!force)
              return Promise.reject(new FrameworkChangeBlockedError(SCORES_MESSAGE, blockedIds));
            mockProjectsService.projects.update((list) =>
              list.map((p) =>
                ids.includes(p.id)
                  ? { ...p, framework: { id: frameworkId, name: frameworkNames[frameworkId] } }
                  : p,
              ),
            );
            return Promise.resolve();
          },
        );

      beforeEach(async () => {
        await store.load('pi-1');
      });

      it('keeps the change of one project pending, with its name, and leaves the dialog open', async () => {
        refuseUnlessForced(['p-1']);
        store.openAssignFramework('p-1');

        await expect(store.confirmAssignFramework('fw-2', 'Advanced')).resolves.toBe(false);

        expect(store.pendingForcedAssignment()).toEqual({
          source: 'project',
          frameworkId: 'fw-2',
          frameworkName: 'Advanced',
          projectIds: ['p-1'],
          blockedProjectNames: ['Apollo'],
        });
        expect(store.assignFrameworkProjectId()).toBe('p-1');
        expect(mockToast.error).not.toHaveBeenCalled();
        expect(mockToast.success).not.toHaveBeenCalled();
      });

      it('names only the projects the backend blocked when several are assigned', async () => {
        refuseUnlessForced(['p-2']);

        await expect(
          store.assignFrameworkToProjects('fw-2', 'Advanced', ['p-1', 'p-2']),
        ).resolves.toBe(false);

        expect(store.pendingForcedAssignment()).toEqual(
          expect.objectContaining({
            source: 'projects',
            projectIds: ['p-1', 'p-2'],
            blockedProjectNames: ['Borealis'],
          }),
        );
      });

      it('names every selected project when the backend does not say which ones are blocked', async () => {
        refuseUnlessForced([]);

        await store.assignFrameworkToProjects('fw-2', 'Advanced', ['p-1', 'p-2']);

        expect(store.pendingForcedAssignment()?.blockedProjectNames).toEqual([
          'Apollo',
          'Borealis',
        ]);
      });

      it('retries with force once confirmed, then closes the dialog and shows the new framework', async () => {
        refuseUnlessForced(['p-1']);
        store.openAssignFramework('p-1');
        await store.confirmAssignFramework('fw-2', 'Advanced');
        mockPiService.assignFrameworkToProjects.mockClear();

        await expect(store.confirmForcedAssignment()).resolves.toBe(true);

        expect(mockPiService.assignFrameworkToProjects).toHaveBeenCalledWith(
          'pi-1',
          'fw-2',
          ['p-1'],
          true,
        );
        expect(store.pendingForcedAssignment()).toBeNull();
        expect(store.assignFrameworkProjectId()).toBeNull();
        expect(store.assignedFrameworkNames()).toEqual({ 'p-1': 'Advanced' });
        expect(mockToast.success).toHaveBeenCalledWith(
          'Advanced assigned to Apollo. Their submitted scores and computed target achievement were deleted.',
        );
      });

      it('closes the several-projects dialog after a confirmed change', async () => {
        refuseUnlessForced(['p-1']);
        store.openAssignToProjects('fw-2');
        await store.assignFrameworkToProjects('fw-2', 'Advanced', ['p-1', 'p-2']);

        await expect(store.confirmForcedAssignment()).resolves.toBe(true);

        expect(store.assignToProjectsFrameworkId()).toBeNull();
        expect(store.pendingForcedAssignment()).toBeNull();
        expect(mockToast.success).toHaveBeenCalledWith(
          'Advanced assigned to 2 projects. Their submitted scores and computed target achievement were deleted.',
        );
      });

      it('keeps the framework and the scores when the change is cancelled', async () => {
        refuseUnlessForced(['p-1']);
        store.openAssignFramework('p-1');
        await store.confirmAssignFramework('fw-2', 'Advanced');
        mockPiService.assignFrameworkToProjects.mockClear();

        store.cancelForcedAssignment();

        expect(store.pendingForcedAssignment()).toBeNull();
        expect(store.assignFrameworkProjectId()).toBe('p-1');
        expect(mockPiService.assignFrameworkToProjects).not.toHaveBeenCalled();
        expect(store.assignedFrameworkNames()).toEqual({});
      });

      it('does nothing when there is no change waiting for confirmation', async () => {
        mockPiService.assignFrameworkToProjects.mockClear();

        await expect(store.confirmForcedAssignment()).resolves.toBe(false);

        expect(mockPiService.assignFrameworkToProjects).not.toHaveBeenCalled();
      });

      it('reports a failed forced change and drops the pending confirmation', async () => {
        refuseUnlessForced(['p-1']);
        store.openAssignFramework('p-1');
        await store.confirmAssignFramework('fw-2', 'Advanced');
        mockPiService.assignFrameworkToProjects.mockRejectedValue(new Error('nope'));

        await expect(store.confirmForcedAssignment()).resolves.toBe(false);

        expect(mockToast.error).toHaveBeenCalledWith(
          'Failed to assign the scoring framework. Please try again.',
        );
        expect(store.pendingForcedAssignment()).toBeNull();
        expect(store.assignFrameworkProjectId()).toBe('p-1');
      });

      it('shows the message of the backend for another refusal, and asks for no confirmation', async () => {
        mockPiService.assignFrameworkToProjects.mockRejectedValue(
          new FrameworkAssignmentRefusedError('Scoring framework is not active'),
        );
        store.openAssignFramework('p-1');

        await expect(store.confirmAssignFramework('fw-2', 'Advanced')).resolves.toBe(false);

        expect(mockToast.error).toHaveBeenCalledWith('Scoring framework is not active');
        expect(store.pendingForcedAssignment()).toBeNull();
        expect(store.assignFrameworkProjectId()).toBe('p-1');
      });

      it('sends the first attempt without force', async () => {
        refuseUnlessForced(['p-1']);
        store.openAssignFramework('p-1');

        await store.confirmAssignFramework('fw-2', 'Advanced');

        expect(mockPiService.assignFrameworkToProjects).toHaveBeenCalledWith(
          'pi-1',
          'fw-2',
          ['p-1'],
          false,
        );
      });
    });

    it('forgets assignments when a PI without them is loaded', async () => {
      await store.load('pi-1');
      store.openAssignFramework('p-1');
      await store.confirmAssignFramework('fw-2', 'Advanced');

      mockProjectsService.projects.set(projectsOnPi);
      await store.load('pi-2');

      expect(store.assignedFrameworkNames()).toEqual({});
    });

    it('a removed project loses its framework', async () => {
      await store.load('pi-1');
      store.openAssignFramework('p-1');
      await store.confirmAssignFramework('fw-2', 'Advanced');
      store.openDeleteConfirm('p-1');

      await store.removeProject();

      expect(store.assignedFrameworkNames()).toEqual({});
      expect(store.assignedFrameworkIds()).toEqual({});
    });

    describe('assigning a framework to several projects', () => {
      beforeEach(async () => {
        await store.load('pi-1');
      });

      it('opens and cancels the dialog for a framework', () => {
        store.openAssignToProjects('fw-2');
        expect(store.assignToProjectsFrameworkId()).toBe('fw-2');
        store.cancelAssignToProjects();
        expect(store.assignToProjectsFrameworkId()).toBeNull();
      });

      it('gives the framework to every chosen project in one backend call', async () => {
        store.openAssignToProjects('fw-2');

        await expect(
          store.assignFrameworkToProjects('fw-2', 'Advanced', ['p-1', 'p-3']),
        ).resolves.toBe(true);

        expect(mockPiService.assignFrameworkToProjects).toHaveBeenCalledTimes(1);
        expect(mockPiService.assignFrameworkToProjects).toHaveBeenCalledWith(
          'pi-1',
          'fw-2',
          ['p-1', 'p-3'],
          false,
        );
        expect(store.assignedFrameworkNames()).toEqual({ 'p-1': 'Advanced', 'p-3': 'Advanced' });
        expect(store.assignToProjectsFrameworkId()).toBeNull();
        expect(mockToast.success).toHaveBeenCalledTimes(1);
        expect(mockToast.success).toHaveBeenCalledWith('Advanced assigned to 2 projects.');
      });

      it('names a single project count correctly', async () => {
        await store.assignFrameworkToProjects('fw-2', 'Advanced', ['p-2']);

        expect(mockToast.success).toHaveBeenCalledWith('Advanced assigned to 1 project.');
      });

      it('replaces the framework a project already had', async () => {
        store.openAssignFramework('p-1');
        await store.confirmAssignFramework('fw-1', 'Standard');

        await store.assignFrameworkToProjects('fw-2', 'Advanced', ['p-1']);

        expect(store.assignedFrameworkNames()).toEqual({ 'p-1': 'Advanced' });
      });

      it('reports a backend refusal once, keeps the dialog open and records nothing', async () => {
        mockPiService.assignFrameworkToProjects.mockRejectedValue(new Error('nope'));
        store.openAssignToProjects('fw-2');

        await expect(
          store.assignFrameworkToProjects('fw-2', 'Advanced', ['p-1', 'p-2', 'p-3']),
        ).resolves.toBe(false);

        expect(mockPiService.assignFrameworkToProjects).toHaveBeenCalledTimes(1);
        expect(mockToast.error).toHaveBeenCalledTimes(1);
        expect(mockToast.success).not.toHaveBeenCalled();
        expect(store.assignToProjectsFrameworkId()).toBe('fw-2');
        expect(store.assignedFrameworkNames()).toEqual({});
      });

      it('ignores projects that are not on the PI and repeated ids', async () => {
        await store.assignFrameworkToProjects('fw-2', 'Advanced', ['p-1', 'p-1', 'p-404']);

        expect(mockPiService.assignFrameworkToProjects).toHaveBeenCalledWith(
          'pi-1',
          'fw-2',
          ['p-1'],
          false,
        );
        expect(mockToast.success).toHaveBeenCalledWith('Advanced assigned to 1 project.');
      });

      it('does nothing without projects, a framework or a PI', async () => {
        await expect(store.assignFrameworkToProjects('fw-2', 'Advanced', [])).resolves.toBe(false);
        await expect(store.assignFrameworkToProjects('fw-2', 'Advanced', ['p-404'])).resolves.toBe(
          false,
        );
        await expect(store.assignFrameworkToProjects('', '', ['p-1'])).resolves.toBe(false);
        expect(mockPiService.assignFrameworkToProjects).not.toHaveBeenCalled();
      });

      it('does nothing when no PI is loaded', async () => {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
          providers: [
            PiDetailStore,
            provideRouter([]),
            { provide: PiService, useValue: mockPiService },
            { provide: ProjectsService, useValue: mockProjectsService },
            { provide: ScoringFrameworksService, useValue: mockFrameworksService },
            { provide: ToastService, useValue: mockToast },
            { provide: SonarProjectsService, useValue: mockSonarProjectsService },
            { provide: ArmServicesService, useValue: mockArmServicesService },
            { provide: ExcelService, useValue: mockExcelService },
            { provide: UploadPreviewStateService, useValue: mockUploadPreviewState },
          ],
        });
        const fresh = TestBed.inject(PiDetailStore);

        await expect(fresh.assignFrameworkToProjects('fw-2', 'Advanced', ['p-1'])).resolves.toBe(
          false,
        );
      });
    });

    describe('viewing a PI framework', () => {
      it('opens and closes the metrics view', () => {
        store.openViewPiFramework('fw-1');
        expect(store.viewingPiFrameworkId()).toBe('fw-1');
        store.closeViewPiFramework();
        expect(store.viewingPiFrameworkId()).toBeNull();
      });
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

    it('blocks External (client) projects with a validation message', async () => {
      mockProjectsService.getAllProjects.mockResolvedValue([
        makeProject({ id: 'p-1' }),
        makeProject({ id: 'p-2' }),
        makeProject({ id: 'p-3', type: 'Internal' }),
      ]);
      await store.load('pi-1');
      await store.assignProjects(['p-1', 'p-2', 'p-3']);
      expect(mockPiService.assignProjects).toHaveBeenCalledWith('pi-1', ['p-3']);
      expect(mockToast.error).toHaveBeenCalledWith(
        'Only internal projects can be assigned to a PI period.',
      );
    });

    it('does not call assignProjects when every selected project is ineligible', async () => {
      mockProjectsService.getAllProjects.mockResolvedValue([makeProject({ id: 'p-1' })]);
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
    it('returns an empty array when the PI has no frameworks', async () => {
      mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), scoringFrameworks: [] });
      await store.load('pi-1');
      expect(store.metricsWithWeights()).toEqual([]);
    });
  });

  describe('projectScores computed', () => {
    it('returns all project scores', async () => {
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
        projectScores: [
          { project: { id: 'p-1', name: 'Alpha' }, targetAchievement: 80, metricScores: [] },
        ],
        metricColumns: [],
      });
      await store.load('pi-1');
      expect(store.paginatedProjectScores().length).toBe(1);
    });

    it('includes a score row when the matching project cannot be found', async () => {
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
        projectScores: [
          { project: { id: 'unknown', name: 'Ghost' }, targetAchievement: 80, metricScores: [] },
        ],
        metricColumns: [],
      });
      await store.load('pi-1');
      expect(store.paginatedProjectScores().some((s) => s.id === 'unknown')).toBe(true);
    });
  });

  describe('Project Scores tab search', () => {
    const withScores = async () => {
      const score = (id: string, name: string) => ({
        project: { id, name, status: 'Active' },
        targetAchievement: 80,
        metricScores: [],
      });
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
        projectScores: [
          score('p-1', 'Apollo'),
          score('p-2', 'Apollo Lite'),
          score('p-3', 'Cygnus'),
        ],
        metricColumns: [],
      });
      await store.load('pi-1');
    };
    const ids = () => store.paginatedProjectScores().map((s) => s.id);

    it('matches project names case-insensitively', async () => {
      await withScores();
      store.setProjectScoresSearch(' apOLLo ');
      expect(ids()).toEqual(['p-1', 'p-2']);
      expect(store.projectScoresTotalElements()).toBe(2);
    });

    it('returns to the first page when the search changes', async () => {
      await withScores();
      store.setProjectScoresPageSize(1);
      store.setProjectScoresPage(3);
      store.setProjectScoresSearch('apollo');
      expect(store.projectScoresCurrentPage()).toBe(1);
      expect(store.projectScoresTotalPages()).toBe(2);
    });

    it('shows nothing when no project matches and everything again when cleared', async () => {
      await withScores();
      store.setProjectScoresSearch('zzz');
      expect(ids()).toEqual([]);
      store.setProjectScoresSearch('');
      expect(store.projectScoresTotalElements()).toBe(3);
    });

    it('does not affect the Projects tab search or Compute All', async () => {
      await withScores();
      store.setProjectScoresSearch('apollo');
      expect(store.projectTableSearch()).toBe('');
      expect(store.projectScores()).toHaveLength(3);
    });
  });

  describe('changes held for review on a completed PI', () => {
    const stabilityScores = {
      projectScores: [
        {
          project: { id: 'p-1', name: 'Alpha' },
          targetAchievement: 80,
          metricScores: [{ achievedScore: 99 }],
        },
        {
          project: { id: 'p-2', name: 'Beta' },
          targetAchievement: 70,
          metricScores: [{ achievedScore: 95 }],
        },
      ],
      metricColumns: ['Operation Stability'],
    };
    const metric = (id: string, over: Record<string, unknown> = {}) => ({
      id: `m-${id}`,
      project: { id, name: id },
      stabilityValue: 99,
      syncStatus: 'SUCCESS',
      errorMessage: null,
      lastSyncedAt: '2026-11-26T10:14:00',
      lastAttemptAt: '2026-11-26T10:14:00',
      heldValue: null,
      heldAt: null,
      ...over,
    });
    const heldMetrics = [
      metric('p-1', { heldValue: 97.5, heldAt: '2026-11-01T10:00:00Z' }),
      metric('p-2'),
    ];
    const held = { 'p-1': { current: 99, held: 97.5, heldAt: '2026-11-01T10:00:00Z' } };

    beforeEach(() => {
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue(stabilityScores);
      mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), status: 'COMPLETED' });
      mockPiService.getStabilityMetrics.mockResolvedValue(heldMetrics);
    });

    const stabilityColumn = () =>
      store.projectScoreColumns().find((c) => c.header === 'Operation Stability');
    const cellOf = () => (stabilityColumn() as { cell: (r: unknown) => string }).cell;

    it('asks for the metric of every project and keeps the held values', async () => {
      await store.load('pi-1');
      expect(mockPiService.getStabilityMetrics).toHaveBeenCalledWith('pi-1', ['p-1', 'p-2']);
      expect(store.heldStability()).toEqual(held);
    });

    it('holds nothing for a PI whose metrics hold no value', async () => {
      mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), status: 'ONGOING' });
      mockPiService.getStabilityMetrics.mockResolvedValue([metric('p-1'), metric('p-2')]);
      await store.load('pi-1');
      expect(store.heldStability()).toEqual({});
    });

    it('counts the flagged projects and words the note for them', async () => {
      await store.load('pi-1');
      expect(store.heldStabilityCount()).toBe(1);
      expect(store.heldStabilityNote()).toContain('value of 1 project');
    });

    it('has no note when nothing is flagged', async () => {
      mockPiService.getStabilityMetrics.mockResolvedValue([]);
      await store.load('pi-1');
      expect(store.heldStabilityCount()).toBe(0);
      expect(store.heldStabilityNote()).toBe('');
    });

    it('shows the saved and the held value in the flagged project cell', async () => {
      await store.load('pi-1');
      expect(cellOf()({ id: 'p-1', scores: { 'Operation Stability': 99 } })).toBe(
        '99% → 97.5% (flagged for review)',
      );
    });

    it('leaves the other project cells as they were', async () => {
      await store.load('pi-1');
      expect(cellOf()({ id: 'p-2', scores: { 'Operation Stability': 95 } })).toBe('95%');
    });

    it('styles the flagged cell as a warning, not an error', async () => {
      await store.load('pi-1');
      const column = stabilityColumn();
      expect(column?.cellClass?.({ id: 'p-1' } as never)).toContain('bg-brandWarning-50');
      expect(column?.cellClass?.({ id: 'p-2' } as never)).toBe('');
    });

    it('leaves other metric columns alone for a flagged project', async () => {
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
        ...stabilityScores,
        metricColumns: ['Quality'],
      });
      await store.load('pi-1');
      const quality = store.projectScoreColumns().find((c) => c.header === 'Quality') as {
        cell: (r: unknown) => string;
      };
      expect(quality.cell({ id: 'p-1', scores: { Quality: 99 } })).toBe('99%');
    });
  });

  describe('projectScoreColumns computed', () => {
    it('marks metric columns as editable score cells while editing', async () => {
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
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
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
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
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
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
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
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

    const fw1 = { id: 'fw-1', name: 'Standard' };
    const fw2 = { id: 'fw-2', name: 'Other' };
    /** One metric per entry: a number or null (the project's score) or undefined (not in its framework). */
    const row = (id: string, name: string, scores: (number | null | undefined)[]) => ({
      project: { id, name, status: 'Active' },
      targetAchievement: null,
      metricScores: scores.map((s, i) =>
        s === undefined ? null : { metricId: `m-${i + 1}`, achievedScore: s },
      ),
    });

    it('is false when the only project is missing a score of its framework', async () => {
      mockProjectsService.projects.set([makeProject({ id: 'p-1', framework: fw1 })]);
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
        projectScores: [row('p-1', 'Alpha', [90, null])],
        metricColumns: ['Quality', 'Delivery'],
      });
      await store.load('pi-1');
      expect(store.canComputeAll()).toBe(false);
    });

    it('is false when the project has no scoring framework', async () => {
      mockProjectsService.projects.set([makeProject({ id: 'p-1' })]);
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
        projectScores: [row('p-1', 'Alpha', [90, 80])],
        metricColumns: ['Quality', 'Delivery'],
      });
      await store.load('pi-1');
      expect(store.canComputeAll()).toBe(false);
    });

    it('is true when a project has every score of its own framework', async () => {
      mockProjectsService.projects.set([makeProject({ id: 'p-1', framework: fw1 })]);
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
        projectScores: [row('p-1', 'Alpha', [90, 80])],
        metricColumns: ['Quality', 'Delivery'],
      });
      await store.load('pi-1');
      expect(store.canComputeAll()).toBe(true);
      expect(store.readyProjectIds()).toEqual(['p-1']);
    });

    it('is true when one project is ready even though another is missing scores', async () => {
      mockProjectsService.projects.set([
        makeProject({ id: 'p-1', framework: fw1 }),
        makeProject({ id: 'p-2', framework: fw1 }),
      ]);
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
        projectScores: [row('p-1', 'Alpha', [90, 80]), row('p-2', 'Beta', [90, null])],
        metricColumns: ['Quality', 'Delivery'],
      });
      await store.load('pi-1');
      expect(store.canComputeAll()).toBe(true);
      expect(store.readyProjectIds()).toEqual(['p-1']);
    });

    it('ignores metrics that are not in the project framework', async () => {
      mockPiService.getById.mockResolvedValue({
        ...makeDetailedPi(),
        scoringFrameworks: [
          { id: 'fw-1', name: 'Standard', projectCount: 1, isActive: true },
          { id: 'fw-2', name: 'Other', projectCount: 1, isActive: true },
        ],
      });
      mockFrameworksService.getMetrics.mockImplementation(async (id: string) =>
        id === 'fw-1'
          ? makeFrameworkMetrics([{ id: 'm-1', name: 'Quality', weight: 1 }])
          : makeFrameworkMetrics([{ id: 'm-2', name: 'Delivery', weight: 1 }]),
      );
      mockProjectsService.projects.set([
        makeProject({ id: 'p-1', framework: fw1 }),
        makeProject({ id: 'p-2', framework: fw2 }),
      ]);
      // Each project is scored on its own metric only; the other column is null for it.
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
        projectScores: [row('p-1', 'Alpha', [90, undefined]), row('p-2', 'Beta', [undefined, 80])],
        metricColumns: ['Quality', 'Delivery'],
      });
      await store.load('pi-1');
      expect(store.readyProjectIds()).toEqual(['p-1', 'p-2']);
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

    const standard = { id: 'fw-1', name: 'Standard' };
    /** Loads the projects; ones listed in `incomplete` are missing a score of their framework. */
    const loadProjects = async (
      projects: Parameters<typeof makeProject>[0][],
      incomplete: string[] = [],
    ) => {
      mockProjectsService.projects.set(projects.map((o) => makeProject(o)));
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
        metricColumns: ['Quality', 'Delivery'],
        projectScores: projects.map((p) => ({
          project: { id: p?.id, name: p?.name ?? 'Project Alpha', status: 'Active' },
          targetAchievement: null,
          metricScores: [
            { metricId: 'm-1', achievedScore: 90 },
            { metricId: 'm-2', achievedScore: incomplete.includes(p?.id ?? '') ? null : 80 },
          ],
        })),
      });
      await store.load('pi-1');
    };

    it('computes target achievement for all projects and reloads data', async () => {
      await loadProjects([
        { id: 'p-1', framework: standard },
        { id: 'p-2', framework: standard },
      ]);
      await store.finalizeAll();
      expect(mockPiService.computePiTargetAchievement).toHaveBeenCalledWith('pi-1');
      expect(mockToast.success).toHaveBeenCalledWith(
        'Project scores computed successfully for all projects.',
      );
      expect(mockPiService.computeTargetAchievement).not.toHaveBeenCalled();
    });

    describe('when some projects have no scoring framework', () => {
      it('computes only the projects that have one and names the skipped ones', async () => {
        await loadProjects([
          { id: 'p-1', name: 'Apollo', framework: standard },
          { id: 'p-2', name: 'Exlibris' },
          { id: 'p-3', name: 'Cygnus', framework: standard },
        ]);
        await store.finalizeAll();
        expect(mockPiService.computePiTargetAchievement).not.toHaveBeenCalled();
        expect(mockPiService.computeTargetAchievement).toHaveBeenCalledTimes(2);
        expect(mockPiService.computeTargetAchievement).toHaveBeenCalledWith('p-1', 'pi-1');
        expect(mockPiService.computeTargetAchievement).toHaveBeenCalledWith('p-3', 'pi-1');
        expect(mockToast.success).toHaveBeenCalledWith(
          'Scores computed for 2 projects. Skipped, no scoring framework: Exlibris.',
        );
      });

      it('reports the projects that fail without stopping the others', async () => {
        await loadProjects([
          { id: 'p-1', name: 'Apollo', framework: standard },
          { id: 'p-2', name: 'Exlibris' },
          { id: 'p-3', name: 'Cygnus', framework: standard },
        ]);
        mockPiService.computeTargetAchievement.mockImplementation((id: string) =>
          id === 'p-3' ? Promise.reject(new Error('boom')) : Promise.resolve(),
        );
        await store.finalizeAll();
        expect(mockPiService.computeTargetAchievement).toHaveBeenCalledTimes(2);
        expect(mockToast.error).toHaveBeenCalledWith(
          '1 computed, 1 failed (Cygnus). Skipped, no scoring framework: Exlibris.',
        );
      });

      it('computes nothing when no project has a framework', async () => {
        await loadProjects([
          { id: 'p-1', name: 'Apollo' },
          { id: 'p-2', name: 'Exlibris' },
        ]);
        await store.finalizeAll();
        expect(mockPiService.computeTargetAchievement).not.toHaveBeenCalled();
        expect(mockToast.error).toHaveBeenCalledWith(
          'No project in this PI has a scoring framework assigned.',
        );
      });
    });

    describe('when some projects are missing scores of their framework', () => {
      it('computes only the complete projects and names the incomplete ones', async () => {
        await loadProjects(
          [
            { id: 'p-1', name: 'Apollo', framework: standard },
            { id: 'p-2', name: 'Borealis', framework: standard },
            { id: 'p-3', name: 'Cygnus', framework: standard },
          ],
          ['p-2'],
        );
        await store.finalizeAll();
        expect(mockPiService.computePiTargetAchievement).not.toHaveBeenCalled();
        expect(mockPiService.computeTargetAchievement).toHaveBeenCalledTimes(2);
        expect(mockPiService.computeTargetAchievement).toHaveBeenCalledWith('p-1', 'pi-1');
        expect(mockPiService.computeTargetAchievement).toHaveBeenCalledWith('p-3', 'pi-1');
        expect(mockToast.success).toHaveBeenCalledWith(
          'Scores computed for 2 projects. Skipped, scores missing: Borealis.',
        );
      });

      it('computes nothing when no project has all its scores', async () => {
        await loadProjects([{ id: 'p-1', name: 'Apollo', framework: standard }], ['p-1']);
        await store.finalizeAll();
        expect(mockPiService.computeTargetAchievement).not.toHaveBeenCalled();
        expect(mockToast.error).toHaveBeenCalledWith(
          'No project has all the scores for its scoring framework yet.',
        );
      });
    });
  });

  describe('exportProjectScores', () => {
    const markScoresComputed = (): void => {
      patchState(unprotected(store), {
        projectScores: [
          { id: 'p-1', projectName: 'Apollo', scores: { 'Target Achievement': 88 } },
          { id: 'p-2', projectName: 'Cygnus', scores: { 'Target Achievement': 70 } },
        ],
      });
    };
    it('does nothing when piId is null', async () => {
      await store.exportProjectScores('excel');
      expect(mockPiService.getPiTargetAchievementExportData).not.toHaveBeenCalled();
    });

    it('is not computed when no project has a Target Achievement yet', async () => {
      await store.load('pi-1');
      patchState(unprotected(store), {
        projectScores: [
          { id: 'p-1', projectName: 'Apollo', scores: { 'Target Achievement': null } },
          { id: 'p-2', projectName: 'Cygnus', scores: { 'Target Achievement': null } },
        ],
      });
      expect(store.hasComputedScores()).toBe(false);
      await store.exportProjectScores('excel');
      expect(mockPiService.getPiTargetAchievementExportData).not.toHaveBeenCalled();
    });

    it('exports when some projects are computed and others still lack a Target Achievement', async () => {
      mockPiService.getPiTargetAchievementExportData.mockResolvedValue({
        metrics: [],
        piPeriod: { code: 'PI-25.1' },
        generatedAt: '2025-04-01',
        generatedBy: 'Kofi',
        projectAchievements: [
          {
            project: { id: 'p-1', name: 'Apollo' },
            scoringFramework: { id: 'fw-1', name: 'Standard' },
            metricScores: [],
            targetAchievementScore: 88,
            calculationDate: '2025-04-01',
          },
          {
            project: { id: 'p-2', name: 'Cygnus' },
            scoringFramework: { id: 'fw-1', name: 'Standard' },
            metricScores: [],
            targetAchievementScore: null,
            calculationDate: null,
          },
        ],
      });
      await store.load('pi-1');
      patchState(unprotected(store), {
        projectScores: [
          { id: 'p-1', projectName: 'Apollo', scores: { 'Target Achievement': 88 } },
          { id: 'p-2', projectName: 'Cygnus', scores: { 'Target Achievement': null } },
        ],
      });
      expect(store.hasComputedScores()).toBe(true);
      await store.exportProjectScores('excel');
      expect(mockExportService.exportAsExcel).toHaveBeenCalled();
      const model = mockExportService.exportAsExcel.mock.calls[0][0];
      expect(model.rows.map((r: unknown[]) => r[0])).toEqual(['Apollo', 'Cygnus']);
    });
    it('is computed when every project has a Target Achievement, even for a PI that is not completed', async () => {
      mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), status: 'ACTIVE' });
      mockPiService.getPiTargetAchievementExportData.mockResolvedValue({
        metrics: [],
        piPeriod: { code: 'PI-25.1' },
        generatedAt: '2025-04-01',
        generatedBy: 'Kofi',
        projectAchievements: [
          {
            project: { id: 'p-1', name: 'Apollo' },
            scoringFramework: { id: 'fw-1', name: 'Standard' },
            metricScores: [],
            targetAchievementScore: 88,
            calculationDate: '2025-04-01',
          },
        ],
      });
      await store.load('pi-1');
      markScoresComputed();
      expect(store.hasComputedScores()).toBe(true);
      await store.exportProjectScores('excel');
      expect(mockExportService.exportAsExcel).toHaveBeenCalled();
    });
    it('does nothing when the scores are not computed yet', async () => {
      await store.load('pi-1');
      await store.exportProjectScores('excel');
      expect(mockPiService.getPiTargetAchievementExportData).not.toHaveBeenCalled();
    });

    it('downloads the export file once the scores are computed', async () => {
      mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), status: 'COMPLETED' });
      mockPiService.getPiTargetAchievementExportData.mockResolvedValue({
        metrics: [{ id: 'm-1', name: 'Quality' }],
        piPeriod: { code: 'PI-25.1' },
        generatedAt: '2025-04-01',
        generatedBy: 'Kofi',
        projectAchievements: [
          {
            project: { id: 'p-9', name: 'Alpha' },
            scoringFramework: { id: 'fw-1', name: 'Standard' },
            metricScores: [{ metricId: 'm-1', metricName: 'Quality', achievedScore: 90 }],
            targetAchievementScore: 88,
            calculationDate: '2025-04-01',
          },
        ],
      });
      await store.load('pi-1');
      markScoresComputed();
      expect(store.isExporting()).toBe(false);
      await store.exportProjectScores('excel');
      expect(mockExportService.exportAsExcel).toHaveBeenCalled();
      expect(mockExportService.exportAsPdf).not.toHaveBeenCalled();
      expect(store.isExporting()).toBe(false);
    });

    it('exports a pdf when the pdf format is chosen', async () => {
      mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), status: 'COMPLETED' });
      mockPiService.getPiTargetAchievementExportData.mockResolvedValue({
        metrics: [],
        piPeriod: { code: 'PI-25.1' },
        generatedAt: '2025-04-01',
        generatedBy: 'Kofi',
        projectAchievements: [
          {
            project: { id: 'p-9', name: 'Alpha' },
            scoringFramework: { id: 'fw-1', name: 'Standard' },
            metricScores: [],
            targetAchievementScore: 88,
            calculationDate: '2025-04-01',
          },
        ],
      });
      await store.load('pi-1');
      markScoresComputed();
      await store.exportProjectScores('pdf');
      expect(mockExportService.exportAsPdf).toHaveBeenCalled();
      expect(mockExportService.exportAsExcel).not.toHaveBeenCalled();
    });
    describe('with a search applied', () => {
      const achievement = (name: string) => ({
        project: { id: name === 'Apollo' ? 'p-1' : 'p-2', name },
        scoringFramework: { id: 'fw-1', name: 'Standard' },
        metricScores: [{ metricId: 'm-1', metricName: 'Quality', achievedScore: 90 }],
        targetAchievementScore: 88,
        calculationDate: '2025-04-01',
      });
      const setup = async (search: string) => {
        mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), status: 'COMPLETED' });
        mockPiService.getPiTargetAchievementExportData.mockResolvedValue({
          metrics: [{ id: 'm-1', name: 'Quality' }],
          piPeriod: { code: 'PI-25.1' },
          generatedAt: '2025-04-01',
          generatedBy: 'Kofi',
          projectAchievements: [achievement('Apollo'), achievement('Cygnus')],
        });
        await store.load('pi-1');
        patchState(unprotected(store), {
          projectScores: [
            { id: 'p-1', projectName: 'Apollo', scores: { 'Target Achievement': 88 } },
            { id: 'p-2', projectName: 'Cygnus', scores: { 'Target Achievement': 70 } },
          ],
        });
        store.setProjectScoresSearch(search);
      };
      it('exports only the projects the search leaves in the table', async () => {
        await setup('apol');
        await store.exportProjectScores('excel');
        const model = mockExportService.exportAsExcel.mock.calls[0][0];
        expect(model.rows.map((r: unknown[]) => r[0])).toEqual(['Apollo']);
        expect(model.metadataRows).toContainEqual(['Search', 'apol']);
      });
      it('tells the user when the search matches nothing and exports no file', async () => {
        await setup('zzz');
        await store.exportProjectScores('pdf');
        expect(mockToast.info).toHaveBeenCalledWith(
          'No project scores match the current search and filters.',
        );
        expect(mockExportService.exportAsPdf).not.toHaveBeenCalled();
      });
      it('exports every project when no search is applied', async () => {
        await setup('');
        await store.exportProjectScores('excel');
        expect(mockExportService.exportAsExcel.mock.calls[0][0].rows).toHaveLength(2);
      });
    });
    it('adds no second toast when the backend refuses the export, and resets isExporting', async () => {
      mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), status: 'COMPLETED' });
      mockPiService.getPiTargetAchievementExportData.mockRejectedValue(new Error('failed'));
      await store.load('pi-1');
      markScoresComputed();
      await store.exportProjectScores('excel');
      expect(mockToast.error).not.toHaveBeenCalled();
      expect(mockExportService.exportAsExcel).not.toHaveBeenCalled();
      expect(store.isExporting()).toBe(false);
    });
    it('shows an error toast and resets isExporting when writing the file fails', async () => {
      mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), status: 'COMPLETED' });
      mockPiService.getPiTargetAchievementExportData.mockResolvedValue({
        metrics: [{ id: 'm-1', name: 'Quality' }],
        piPeriod: { code: 'PI-25.1' },
        generatedAt: '2025-04-01',
        generatedBy: 'Kofi',
        projectAchievements: [
          {
            project: { id: 'p-1', name: 'Apollo' },
            scoringFramework: { id: 'fw-1', name: 'Standard' },
            metricScores: [{ metricId: 'm-1', metricName: 'Quality', achievedScore: 90 }],
            targetAchievementScore: 88,
            calculationDate: '2025-04-01',
          },
        ],
      });
      mockExportService.exportAsExcel.mockRejectedValue(new Error('disk full'));
      await store.load('pi-1');
      markScoresComputed();
      await store.exportProjectScores('excel');
      expect(mockToast.error).toHaveBeenCalledWith(
        'The project scores could not be exported. Please try again.',
      );
      expect(store.isExporting()).toBe(false);
    });
    it('tells the user instead of exporting when there are no scores', async () => {
      mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), status: 'COMPLETED' });
      mockPiService.getPiTargetAchievementExportData.mockResolvedValue({
        metrics: [],
        piPeriod: { code: 'PI-25.1' },
        generatedAt: '2025-04-01',
        generatedBy: 'Kofi',
        projectAchievements: [],
      });
      await store.load('pi-1');
      markScoresComputed();
      await store.exportProjectScores('pdf');
      expect(mockToast.info).toHaveBeenCalledWith('There are no project scores to export yet.');
      expect(mockExportService.exportAsPdf).not.toHaveBeenCalled();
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
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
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

    describe('Operational Stability sync', () => {
      const synced = (status: 'SUCCESS' | 'FAILED', message: string | null = null) => ({
        id: 'os-1',
        project: { id: 'p-1', name: 'Alpha' },
        syncStatus: status,
        stabilityValue: 98,
        errorMessage: message,
      });

      it('syncs the PI, reloads the project scores and reports success', async () => {
        mockPiService.syncOperationalStability.mockResolvedValue([synced('SUCCESS')]);
        await store.load('pi-1');
        mockPiService.getProjectScoresForFrameworks.mockClear();
        await store.syncOperationalStability();
        expect(mockPiService.syncOperationalStability).toHaveBeenCalledWith('pi-1');
        expect(mockPiService.getProjectScoresForFrameworks).toHaveBeenCalled();
        expect(mockToast.success).toHaveBeenCalledWith(
          'Operational Stability synced for 1 project.',
        );
        expect(store.isSyncingStability()).toBe(false);
      });

      it('tells the user when every project failed to sync', async () => {
        mockPiService.syncOperationalStability.mockResolvedValue([
          synced('FAILED', 'SLA Monitor is unreachable'),
        ]);
        await store.load('pi-1');
        await store.syncOperationalStability();
        expect(mockToast.error).toHaveBeenCalledWith(
          'Operational Stability could not be synced. SLA Monitor is unreachable',
        );
      });

      const savedMetric = (over: Record<string, unknown> = {}) => ({
        id: 'm-1',
        project: { id: 'p-1', name: 'Alpha' },
        stabilityValue: 90,
        syncStatus: 'FAILED',
        errorMessage: 'project not in the service mapping',
        lastSyncedAt: '2026-11-20T09:00:00',
        lastAttemptAt: '2026-11-26T10:14:00',
        heldValue: null,
        heldAt: null,
        ...over,
      });

      it('highlights projects that failed to sync and clears them once they sync', async () => {
        mockPiService.syncOperationalStability.mockResolvedValueOnce([
          synced('FAILED', 'No uptime data'),
        ]);
        mockPiService.getStabilityMetrics.mockResolvedValue([
          savedMetric({ errorMessage: 'No uptime data' }),
        ]);
        await store.load('pi-1');
        await store.syncOperationalStability();
        expect(store.unsyncedStability()).toEqual({ 'p-1': 'No uptime data' });
        const projectColumn = store.projectScoreColumns()[0];
        const row = { id: 'p-1' } as never;
        expect(projectColumn.cellClass?.(row)).toContain('bg-brandError-50');
        expect(projectColumn.cellClass?.({ id: 'p-2' } as never)).toBe('');

        mockPiService.syncOperationalStability.mockResolvedValueOnce([synced('SUCCESS')]);
        mockPiService.getStabilityMetrics.mockResolvedValue([
          savedMetric({ syncStatus: 'SUCCESS', errorMessage: null }),
        ]);
        await store.syncOperationalStability();
        expect(store.unsyncedStability()).toEqual({});
      });

      it('keeps the failed marking and the reason after a reload', async () => {
        mockPiService.getStabilityMetrics.mockResolvedValue([savedMetric()]);
        await store.load('pi-1');
        expect(store.unsyncedStability()).toEqual({ 'p-1': 'project not in the service mapping' });
        expect(store.stabilitySync()['p-1']).toMatchObject({
          syncStatus: 'FAILED',
          errorMessage: 'project not in the service mapping',
          lastSyncedAt: '2026-11-20T09:00:00',
          lastAttemptAt: '2026-11-26T10:14:00',
        });
        expect(store.projectScoreColumns()[0].cellClass?.({ id: 'p-1' } as never)).toContain(
          'bg-brandError-50',
        );
      });

      it('keeps the last successful sync time on a project whose latest attempt failed', async () => {
        mockPiService.getStabilityMetrics.mockResolvedValue([savedMetric()]);
        await store.load('pi-1');
        expect(store.stabilitySync()['p-1'].lastSyncedAt).toBe('2026-11-20T09:00:00');
      });

      it('marks only the projects that failed', async () => {
        mockPiService.getStabilityMetrics.mockResolvedValue([
          savedMetric(),
          savedMetric({
            id: 'm-2',
            project: { id: 'p-2', name: 'Beta' },
            syncStatus: 'SUCCESS',
            errorMessage: null,
          }),
        ]);
        await store.load('pi-1');
        expect(Object.keys(store.unsyncedStability())).toEqual(['p-1']);
      });

      it('stops syncing and adds no toast of its own when the request fails', async () => {
        mockPiService.syncOperationalStability.mockRejectedValue(new Error('boom'));
        await store.load('pi-1');
        await store.syncOperationalStability();
        expect(store.isSyncingStability()).toBe(false);
        expect(mockToast.error).not.toHaveBeenCalled();
      });

      it('shows the synced score in the open form and the table', async () => {
        mockPiService.getProjectScoresForFrameworks
          .mockResolvedValueOnce({ projectScores: [], metricColumns: [] })
          .mockResolvedValue({
            projectScores: [
              {
                project: { id: 'p-1', name: 'Alpha' },
                targetAchievement: 80,
                metricScores: [{ achievedScore: 98 }],
              },
            ],
            metricColumns: ['Operation Stability'],
          });
        mockPiService.syncProjectOperationalStability.mockResolvedValue(synced('SUCCESS'));
        mockFrameworksService.getMetrics.mockResolvedValue(
          makeFrameworkMetrics([{ id: 'm-os', name: 'Operation Stability', weight: 0.5 }]),
        );
        await store.load('pi-1');
        await store.openAddScoresModal('p-1');
        await store.syncProjectStability();
        expect(mockPiService.syncProjectOperationalStability).toHaveBeenCalledWith('p-1', 'pi-1');
        expect(store.metricScoresMap()['m-os']).toBe('98');
        expect(mockToast.success).toHaveBeenCalledWith('Operational Stability synced for Alpha.');
      });

      it('asks whether to keep a manually entered score that differs from the synced value', async () => {
        mockPiService.getProjectScoresForFrameworks
          .mockResolvedValueOnce({ projectScores: [], metricColumns: [] })
          .mockResolvedValue({
            projectScores: [
              {
                project: { id: 'p-1', name: 'Alpha' },
                targetAchievement: 80,
                metricScores: [{ achievedScore: 85 }],
              },
            ],
            metricColumns: ['Operation Stability'],
          });
        mockPiService.syncProjectOperationalStability.mockResolvedValue(synced('SUCCESS'));
        mockFrameworksService.getMetrics.mockResolvedValue(
          makeFrameworkMetrics([{ id: 'm-os', name: 'Operation Stability', weight: 0.5 }]),
        );
        await store.load('pi-1');
        await store.openAddScoresModal('p-1');
        await store.syncProjectStability();
        expect(store.metricScoresMap()['m-os']).toBe('85');
        expect(mockToast.success).not.toHaveBeenCalled();
        expect(store.stabilityConflict()).toEqual({
          projectName: 'Alpha',
          metricId: 'm-os',
          saved: 85,
          synced: 98,
        });
      });

      describe('manual score conflict', () => {
        const openConflict = async () => {
          mockPiService.getProjectScoresForFrameworks
            .mockResolvedValueOnce({ projectScores: [], metricColumns: [] })
            .mockResolvedValue({
              projectScores: [
                {
                  project: { id: 'p-1', name: 'Alpha' },
                  targetAchievement: 80,
                  metricScores: [{ achievedScore: 85 }],
                },
              ],
              metricColumns: ['Operation Stability'],
            });
          mockPiService.syncProjectOperationalStability.mockResolvedValue(synced('SUCCESS'));
          mockFrameworksService.getMetrics.mockResolvedValue(
            makeFrameworkMetrics([{ id: 'm-os', name: 'Operation Stability', weight: 0.5 }]),
          );
          await store.load('pi-1');
          await store.openAddScoresModal('p-1');
          await store.syncProjectStability();
        };

        it('puts the synced value in the form when the user chooses to use it', async () => {
          await openConflict();
          store.useSyncedStability();
          expect(store.metricScoresMap()['m-os']).toBe('98');
          expect(store.stabilityConflict()).toBeNull();
        });

        it('leaves the manual score when the user chooses to keep it', async () => {
          await openConflict();
          store.keepManualStability();
          expect(store.metricScoresMap()['m-os']).toBe('85');
          expect(store.stabilityConflict()).toBeNull();
        });

        it('clears the question when the score form is closed', async () => {
          await openConflict();
          store.closeAddScoresModal();
          expect(store.stabilityConflict()).toBeNull();
        });

        it('does nothing when there is no conflict to resolve', () => {
          store.useSyncedStability();
          expect(store.stabilityConflict()).toBeNull();
        });
      });

      it('lets the user edit the Operation Stability score after a sync filled it in', async () => {
        mockPiService.getProjectScoresForFrameworks
          .mockResolvedValueOnce({ projectScores: [], metricColumns: [] })
          .mockResolvedValue({
            projectScores: [
              {
                project: { id: 'p-1', name: 'Alpha' },
                targetAchievement: 80,
                metricScores: [{ achievedScore: 98 }],
              },
            ],
            metricColumns: ['Operation Stability'],
          });
        mockPiService.syncProjectOperationalStability.mockResolvedValue(synced('SUCCESS'));
        mockFrameworksService.getMetrics.mockResolvedValue(
          makeFrameworkMetrics([{ id: 'm-os', name: 'Operation Stability', weight: 0.5 }]),
        );
        await store.load('pi-1');
        await store.openAddScoresModal('p-1');
        await store.syncProjectStability();
        store.onScoreInput('m-os', '90');
        expect(store.metricScoresMap()['m-os']).toBe('90');
        expect(store.metricScoreErrors()['m-os']).toBe('');
      });
    });

    it('openAddScoresModal loads the Grafana dashboards for the project and PI', async () => {
      mockArmServicesService.fetchDashboardLinks.mockResolvedValue([
        { name: 'svc-backend', url: 'https://grafana/d/1' },
      ]);
      await store.load('pi-1');
      await store.openAddScoresModal('p-1');
      expect(mockArmServicesService.fetchDashboardLinks).toHaveBeenCalledWith(
        'p-1',
        'pi-1',
        store.pi(),
      );
      expect(store.stabilityDashboards()).toEqual([
        { name: 'svc-backend', url: 'https://grafana/d/1' },
      ]);
    });

    it('closeAddScoresModal clears the Grafana dashboards', async () => {
      mockArmServicesService.fetchDashboardLinks.mockResolvedValue([
        { name: 'svc-backend', url: 'https://grafana/d/1' },
      ]);
      await store.load('pi-1');
      await store.openAddScoresModal('p-1');
      store.closeAddScoresModal();
      expect(store.stabilityDashboards()).toEqual([]);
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
        }),
        makeProject({
          id: 'p-2',
          name: 'Beta',
          type: 'Internal',
        }),
      ]);
      await store.load('pi-1');
      await store.openAddProjectModal();
      store.setProjectSearchQuery('alp');
      expect(store.filteredAvailableProjects().map((p) => p.id)).toEqual(['p-1']);
    });

    it('excludes External (client) projects from filteredAvailableProjects', async () => {
      mockProjectsService.getAllProjects.mockResolvedValue([
        makeProject({ id: 'p-1', type: 'Internal' }),
        makeProject({ id: 'p-2', type: 'External' }),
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

  describe('Projects tab framework filter', () => {
    const withFrameworks = async () => {
      mockProjectsService.projects.set([
        makeProject({ id: 'p-1', name: 'Apollo', framework: { id: 'fw-1', name: 'Standard' } }),
        makeProject({ id: 'p-2', name: 'Borealis', framework: { id: 'fw-2', name: 'Advanced' } }),
        makeProject({ id: 'p-3', name: 'Cygnus' }),
      ]);
      await store.load('pi-1');
    };
    const ids = () => store.paginatedProjects().map((p) => p.id);

    it('shows every project by default', async () => {
      await withFrameworks();
      expect(ids()).toEqual(['p-1', 'p-2', 'p-3']);
      expect(store.projectsTotalElements()).toBe(3);
    });

    it('narrows to the projects scored with the chosen framework', async () => {
      await withFrameworks();
      store.setProjectFrameworkFilter('fw-2');
      expect(ids()).toEqual(['p-2']);
      expect(store.projectsTotalElements()).toBe(1);
    });

    it('narrows to the projects that have no framework yet', async () => {
      await withFrameworks();
      store.setProjectFrameworkFilter(NO_FRAMEWORK_FILTER);
      expect(ids()).toEqual(['p-3']);
    });

    it('reports the end of the visible range for the filtered projects', async () => {
      await withFrameworks();
      store.setProjectFrameworkFilter('fw-1');
      expect(store.projectPageRangeEnd()).toBe(1);
    });

    it('returns to the first page and shows everything again when cleared', async () => {
      await withFrameworks();
      store.setProjectsPageSize(1);
      store.setProjectPage(3);
      store.setProjectFrameworkFilter('fw-1');
      expect(store.projectCurrentPage()).toBe(1);
      store.setProjectFrameworkFilter('');
      expect(store.projectsTotalElements()).toBe(3);
    });
  });

  describe('Projects tab search', () => {
    const withProjects = async () => {
      mockProjectsService.projects.set([
        makeProject({ id: 'p-1', name: 'Apollo', framework: { id: 'fw-1', name: 'Standard' } }),
        makeProject({
          id: 'p-2',
          name: 'Apollo Lite',
          framework: { id: 'fw-2', name: 'Advanced' },
        }),
        makeProject({ id: 'p-3', name: 'Cygnus' }),
      ]);
      await store.load('pi-1');
    };
    const ids = () => store.paginatedProjects().map((p) => p.id);

    it('matches project names case-insensitively', async () => {
      await withProjects();
      store.setProjectTableSearch('  apOLLo ');
      expect(ids()).toEqual(['p-1', 'p-2']);
      expect(store.projectsTotalElements()).toBe(2);
    });

    it('combines with the framework filter', async () => {
      await withProjects();
      store.setProjectTableSearch('apollo');
      store.setProjectFrameworkFilter('fw-2');
      expect(ids()).toEqual(['p-2']);
    });

    it('returns to the first page when the search changes', async () => {
      await withProjects();
      store.setProjectsPageSize(1);
      store.setProjectPage(3);
      store.setProjectTableSearch('apollo');
      expect(store.projectCurrentPage()).toBe(1);
    });

    it('shows nothing when no project matches and everything again when cleared', async () => {
      await withProjects();
      store.setProjectTableSearch('zzz');
      expect(ids()).toEqual([]);
      store.setProjectTableSearch('');
      expect(store.projectsTotalElements()).toBe(3);
    });

    it('does not touch the Add Project dialog search', async () => {
      await withProjects();
      store.setProjectTableSearch('apollo');
      expect(store.projectSearchQuery()).toBe('');
    });

    it('clears the search when another PI is loaded', async () => {
      await withProjects();
      store.setProjectTableSearch('apollo');
      await store.load('pi-2');
      expect(store.projectTableSearch()).toBe('');
    });
  });

  describe('Project Scores tab framework filter', () => {
    const twoFrameworkPi = () => ({
      ...makeDetailedPi(),
      scoringFrameworks: [
        { id: 'fw-1', name: 'Standard', projectCount: 1, isActive: true },
        { id: 'fw-2', name: 'Advanced', projectCount: 1, isActive: true },
      ],
    });
    const scoresFor = (id: string, columns: string[]) => ({
      piPeriod: { id: 'pi-1', code: 'PI-25.1' },
      metricColumns: columns,
      projectScores: [
        {
          project: { id, name: id, status: 'Active' },
          metricScores: columns.map((_, i) => ({ metricId: String(i), achievedScore: 10 })),
          targetAchievement: 80,
        },
      ],
    });
    const withTwoFrameworks = async () => {
      mockPiService.getById.mockResolvedValue(twoFrameworkPi());
      await store.load('pi-1');
      mockPiService.getProjectScoresForFrameworks.mockClear();
    };

    it('loads the scores of every framework the PI uses by default', async () => {
      mockPiService.getById.mockResolvedValue(twoFrameworkPi());
      await store.load('pi-1');
      expect(mockPiService.getProjectScoresForFrameworks).toHaveBeenCalledWith('pi-1', [
        'fw-1',
        'fw-2',
      ]);
      expect(store.projectScoresFrameworkFilter()).toBe('');
    });

    it('asks the backend for the chosen framework only', async () => {
      await withTwoFrameworks();
      await store.setProjectScoresFrameworkFilter('fw-2');
      expect(mockPiService.getProjectScoresForFrameworks).toHaveBeenCalledWith('pi-1', ['fw-2']);
    });

    it('shows the projects and columns the backend returns for that framework', async () => {
      await withTwoFrameworks();
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue(scoresFor('p-2', ['Delivery']));
      await store.setProjectScoresFrameworkFilter('fw-2');
      expect(store.projectScores().map((p) => p.id)).toEqual(['p-2']);
      expect(store.projectScoreColumns().map((c) => c.header)).toEqual([
        'Projects',
        'Delivery',
        'Target Achievement',
      ]);
    });

    it('updates when a different framework is chosen', async () => {
      await withTwoFrameworks();
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue(scoresFor('p-1', ['Quality']));
      await store.setProjectScoresFrameworkFilter('fw-1');
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue(scoresFor('p-2', ['Delivery']));
      await store.setProjectScoresFrameworkFilter('fw-2');
      expect(store.projectScores().map((p) => p.id)).toEqual(['p-2']);
      expect(store.metricColumns()).toEqual(['Delivery']);
    });

    it('returns to the first page when the framework changes', async () => {
      await withTwoFrameworks();
      store.setProjectScoresPageSize(1);
      store.setProjectScoresPage(3);
      await store.setProjectScoresFrameworkFilter('fw-1');
      expect(store.projectScoresCurrentPage()).toBe(1);
    });

    it('goes back to every framework when the filter is cleared', async () => {
      await withTwoFrameworks();
      await store.setProjectScoresFrameworkFilter('fw-1');
      mockPiService.getProjectScoresForFrameworks.mockClear();
      await store.setProjectScoresFrameworkFilter('');
      expect(mockPiService.getProjectScoresForFrameworks).toHaveBeenCalledWith('pi-1', [
        'fw-1',
        'fw-2',
      ]);
    });

    it('is empty when the chosen framework has no projects', async () => {
      await withTwoFrameworks();
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
        piPeriod: { id: 'pi-1', code: 'PI-25.1' },
        metricColumns: ['Quality'],
        projectScores: [],
      });
      await store.setProjectScoresFrameworkFilter('fw-1');
      expect(store.projectScores()).toEqual([]);
    });

    it('falls back to every framework when the chosen one is no longer on the PI', async () => {
      await withTwoFrameworks();
      await store.setProjectScoresFrameworkFilter('fw-gone');
      expect(mockPiService.getProjectScoresForFrameworks).toHaveBeenLastCalledWith('pi-1', [
        'fw-1',
        'fw-2',
      ]);
    });

    it('leaves the Projects tab filter alone', async () => {
      await withTwoFrameworks();
      await store.setProjectScoresFrameworkFilter('fw-1');
      expect(store.projectFrameworkFilter()).toBe('');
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

    it('scores the new projects with the framework chosen in the dialog', async () => {
      mockPiService.getById.mockResolvedValue({
        ...makeDetailedPi(),
        scoringFrameworks: [{ id: 'fw-1', name: 'Standard', projectCount: 0, isActive: true }],
      });
      await store.load('pi-1');
      store.setAddProjectFramework('fw-1');
      store.toggleProjectSelection('p-2');
      await store.confirmAddProjects();
      expect(mockPiService.assignProjects).toHaveBeenCalledWith('pi-1', ['p-2']);
      expect(mockPiService.assignFrameworkToProjects).toHaveBeenCalledWith('pi-1', 'fw-1', ['p-2']);
      expect(store.addProjectFrameworkId()).toBe('');
    });

    it('does not assign a framework when none was chosen', async () => {
      await store.load('pi-1');
      store.toggleProjectSelection('p-2');
      await store.confirmAddProjects();
      expect(mockPiService.assignFrameworkToProjects).not.toHaveBeenCalled();
    });

    it('reports a generic message when the framework fails for another reason', async () => {
      mockPiService.assignFrameworkToProjects.mockRejectedValue(new Error('network'));
      await store.load('pi-1');
      store.setAddProjectFramework('unknown-fw');
      store.toggleProjectSelection('p-2');
      await store.confirmAddProjects();
      expect(mockToast.error).toHaveBeenCalledWith(
        'The projects were added, but the scoring framework could not be assigned.',
      );
    });

    it('keeps the added projects and reports the refusal when the framework is refused', async () => {
      mockPiService.assignFrameworkToProjects.mockRejectedValue(
        new FrameworkAssignmentRefusedError('Framework is not active'),
      );
      await store.load('pi-1');
      store.setAddProjectFramework('fw-1');
      store.toggleProjectSelection('p-2');
      await store.confirmAddProjects();
      expect(mockPiService.assignProjects).toHaveBeenCalled();
      expect(mockToast.error).toHaveBeenCalledWith('Framework is not active');
    });

    it('forgets the chosen framework when the dialog is closed', async () => {
      store.setAddProjectFramework('fw-1');
      store.closeAddProjectModal();
      expect(store.addProjectFrameworkId()).toBe('');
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

    it('blocks External (client) projects with a validation message', async () => {
      mockProjectsService.getAllProjects.mockResolvedValue([
        makeProject({ id: 'p-1' }),
        makeProject({ id: 'p-2', type: 'Internal' }),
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
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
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
      store.closeAllDropdowns();
      expect(store.uploadDropdownOpen()).toBe(false);
      expect(store.addProjectDropdownOpen()).toBe(false);
      expect(store.showManageColumns()).toBe(false);
      expect(store.projectOpenMenuId()).toBeNull();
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
    it('downloadProjectScoresTemplate only includes Internal projects', async () => {
      mockProjectsService.projects.set([
        makeProject({ id: 'p-1', type: 'Internal' }),
        makeProject({ id: 'p-2' }),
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
      mockFrameworksService.getMetrics.mockResolvedValue(
        makeFrameworkMetrics([
          { id: 'm-1', name: 'Quality', weight: 0.5 },
          { id: 'm-2', name: 'Stakeholders Satisfaction', weight: 0.5 },
        ]),
      );
      mockProjectsService.projects.set([makeProject({ id: 'p-1', type: 'Internal' })]);
      await store.load('pi-1');
      store.downloadProjectScoresTemplate();
      expect(mockExcelService.downloadTemplate).toHaveBeenCalledWith(
        'project-scores-template.xlsx',
        ['Project ID', 'Project Name', 'Quality'],
        [['p-1', 'Project Alpha', '']],
      );
    });

    it('downloadPiObjectivesTemplate only includes Internal projects', async () => {
      mockProjectsService.projects.set([makeProject({ id: 'p-1', type: 'Internal' })]);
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

    it('only sends the metrics of the framework assigned to each project', async () => {
      mockPiService.getById.mockResolvedValue({
        ...makeDetailedPi(),
        scoringFrameworks: [
          { id: 'fw-1', name: 'Standard', projectCount: 1, isActive: true },
          { id: 'fw-2', name: 'Advanced', projectCount: 0, isActive: true },
        ],
      });
      mockFrameworksService.getMetrics.mockImplementation(async (id: string) =>
        id === 'fw-1'
          ? makeFrameworkMetrics([{ id: 'm-1', name: 'Quality', weight: 1 }])
          : makeFrameworkMetrics([{ id: 'm-2', name: 'Delivery', weight: 1 }]),
      );
      mockProjectsService.projects.set([
        makeProject({ id: 'p-1', type: 'Internal', framework: { id: 'fw-1', name: 'Standard' } }),
      ]);
      await store.load('pi-1');
      store.openUploadScores('project-scores');
      patchState(unprotected(store), {
        uploadPreviewRows: [{ 'Project ID': 'p-1', Quality: '80', Delivery: '70' }],
      });
      await store.submitUploadedScores();
      expect(mockPiService.submitBatchProjectMetricScores).toHaveBeenCalledWith(
        'pi-1',
        [{ projectId: 'p-1', scores: [{ metricId: 'm-1', achievedScore: 80 }] }],
        undefined,
        undefined,
      );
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
        }),
        makeProject({
          id: 'p-2',
          name: 'Beta',
          type: 'Internal',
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
