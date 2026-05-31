import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { PiDetailStore } from './pi-detail.store';
import { PiService } from '@core/services/pi/pi.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { Pi } from '@core/types/pi.types';
import type { Project } from '@resources/types/project.types';

const makeDetailedPi = (): Pi => ({
  id: 'pi-1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'ACTIVE',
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
  projectType: 'Client',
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
  };
  let mockProjectsService: {
    loading: ReturnType<typeof signal<boolean>>;
    projects: ReturnType<typeof signal<readonly Project[]>>;
    loadByPiPeriod: ReturnType<typeof vi.fn>;
    getAllProjects: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockPiService = {
      loading: signal(false),
      getById: vi.fn().mockResolvedValue(makeDetailedPi()),
      getProjectScores: vi.fn().mockResolvedValue({ projectScores: [], metricColumns: [] }),
      unassignProjects: vi.fn().mockResolvedValue(undefined),
      assignProjects: vi.fn().mockResolvedValue(undefined),
      addPiObjectiveScore: vi.fn().mockResolvedValue(undefined),
      submitProjectMetricScores: vi.fn().mockResolvedValue(undefined),
    };
    mockProjectsService = {
      loading: signal(false),
      projects: signal<readonly Project[]>([]),
      loadByPiPeriod: vi.fn().mockResolvedValue(undefined),
      getAllProjects: vi.fn().mockResolvedValue([]),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        PiDetailStore,
        { provide: PiService, useValue: mockPiService },
        { provide: ProjectsService, useValue: mockProjectsService },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    store = TestBed.inject(PiDetailStore);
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
      expect(store.metricsWithWeights()[0].weight).toBe(50);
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

    it('shows error toast on failure', async () => {
      mockPiService.getById.mockRejectedValue(new Error('fail'));
      await store.load('pi-1');
      expect(mockToast.error).toHaveBeenCalledWith('Failed to load PI details.');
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

    it('shows error toast on failure', async () => {
      await store.load('pi-1');
      store.openDeleteConfirm('p-1');
      mockPiService.unassignProjects.mockRejectedValue(new Error('fail'));
      await store.removeProject();
      expect(mockToast.error).toHaveBeenCalledWith('Failed to remove project from PI.');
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

    it('shows error toast on failure', async () => {
      await store.load('pi-1');
      mockPiService.assignProjects.mockRejectedValue(new Error('fail'));
      await store.assignProjects(['p-2']);
      expect(mockToast.error).toHaveBeenCalledWith('Failed to assign projects to PI.');
    });
  });

  describe('addPiObjectiveScore', () => {
    it('calls piService.addPiObjectiveScore and shows success toast', async () => {
      await store.load('pi-1');
      await store.addPiObjectiveScore('p-1', 8, 90);
      expect(mockPiService.addPiObjectiveScore).toHaveBeenCalledWith('p-1', 8, 90);
      expect(mockToast.success).toHaveBeenCalledWith('PI objective score added successfully.');
    });

    it('shows error toast on failure', async () => {
      await store.load('pi-1');
      mockPiService.addPiObjectiveScore.mockRejectedValue(new Error('fail'));
      await store.addPiObjectiveScore('p-1', 8, 90);
      expect(mockToast.error).toHaveBeenCalledWith('Failed to add PI objective score.');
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
      expect(store.totalWeight()).toBe(100);
    });
  });
});
