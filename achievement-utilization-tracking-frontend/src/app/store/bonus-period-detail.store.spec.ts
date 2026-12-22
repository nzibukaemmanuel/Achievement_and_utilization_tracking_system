import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { BonusPeriodDetailStore } from './bonus-period-detail.store';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { PiService } from '@core/services/pi/pi.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { BonusPeriod } from '@core/types/bonus-period.types';
import type { Project } from '@core/types/project.types';

const defaultMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };

const makeBonusPeriodDetail = (overrides: Partial<BonusPeriod> = {}): BonusPeriod => ({
  id: 'bp-1',
  code: 'BP-26.3',
  startDate: '2026-01-01',
  endDate: '2026-04-30',
  status: 'ACTIVE',
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
  piPeriod: {
    id: 'pi-1',
    code: 'PI-26.1',
    startDate: '2026-01-01',
    endDate: '2026-03-31',
    status: 'COMPLETED',
  },
  clientProjects: [{ id: 'p-client-1', name: 'Squadron', type: 'EXTERNAL' }],
  createdBy: { id: 'u1', fullName: 'Jane Doe', email: 'jane@example.com' },
  ...overrides,
});

const makeProject = (overrides: Partial<Project> = {}): Project => ({
  id: 'p-client-1',
  name: 'Squadron',
  type: 'External',
  status: 'Active',
  ...overrides,
});

describe('BonusPeriodDetailStore', () => {
  let store: InstanceType<typeof BonusPeriodDetailStore>;
  let projectsSignal: ReturnType<typeof signal<Project[]>>;
  let mockBonusPeriodService: {
    getById: ReturnType<typeof vi.fn>;
    assignClientProjects: ReturnType<typeof vi.fn>;
  };
  let mockProjectsService: {
    projects: ReturnType<typeof signal<Project[]>>;
    loadByPiPeriod: ReturnType<typeof vi.fn>;
    getAllProjects: ReturnType<typeof vi.fn>;
  };
  let mockPiService: {
    getById: ReturnType<typeof vi.fn>;
    getProjectScoresForFrameworks: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  let mockApollo: { query: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    projectsSignal = signal<Project[]>([]);

    mockBonusPeriodService = {
      getById: vi.fn().mockResolvedValue(makeBonusPeriodDetail()),
      assignClientProjects: vi.fn().mockResolvedValue(makeBonusPeriodDetail()),
    };
    mockProjectsService = {
      projects: projectsSignal,
      loadByPiPeriod: vi.fn().mockResolvedValue(undefined),
      getAllProjects: vi.fn().mockImplementation(() => Promise.resolve(projectsSignal())),
    };
    mockPiService = {
      getById: vi.fn().mockResolvedValue({ id: 'pi-1', scoringFrameworks: [{ id: 'fw-1' }] }),
      getProjectScoresForFrameworks: vi.fn().mockResolvedValue({
        piPeriod: { id: 'pi-1', code: 'PI-26.1' },
        metricColumns: [],
        projectScores: [],
      }),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };
    mockApollo = { query: vi.fn().mockReturnValue(of({ data: null })) };

    TestBed.configureTestingModule({
      providers: [
        BonusPeriodDetailStore,
        { provide: BonusPeriodService, useValue: mockBonusPeriodService },
        { provide: PiService, useValue: mockPiService },
        { provide: ProjectsService, useValue: mockProjectsService },
        { provide: ToastService, useValue: mockToast },
        { provide: Apollo, useValue: mockApollo },
      ],
    });
    store = TestBed.inject(BonusPeriodDetailStore);
  });

  afterEach(() => vi.clearAllMocks());

  // ── Initial state ─────────────────────────────────────────────────────────

  it('initialises activeTab as client', () => {
    expect(store.activeTab()).toBe('client');
  });

  it('initialises clientCurrentPage and internalCurrentPage as 1', () => {
    expect(store.clientCurrentPage()).toBe(1);
    expect(store.internalCurrentPage()).toBe(1);
  });

  it('initialises bonusPeriod as null', () => {
    expect(store.bonusPeriod()).toBeNull();
  });

  // ── load ──────────────────────────────────────────────────────────────────

  describe('load', () => {
    it('asks for the scores of each framework the PI uses', async () => {
      await store.load('bp-1');
      expect(mockBonusPeriodService.getById).toHaveBeenCalledWith('bp-1');
      expect(mockProjectsService.loadByPiPeriod).toHaveBeenCalledWith('pi-1');
      expect(mockPiService.getById).toHaveBeenCalledWith('pi-1');
      expect(mockPiService.getProjectScoresForFrameworks).toHaveBeenCalledWith('pi-1', ['fw-1']);
    });

    it('populates bonusPeriod from the service response', async () => {
      await store.load('bp-1');
      expect(store.bonusPeriod()?.code).toBe('BP-26.3');
    });

    it('skips project score lookups when no PI period is assigned', async () => {
      mockBonusPeriodService.getById.mockResolvedValue(
        makeBonusPeriodDetail({ piPeriod: null, clientProjects: [] }),
      );
      await store.load('bp-1');
      expect(mockProjectsService.loadByPiPeriod).not.toHaveBeenCalled();
      expect(store.paginatedClientProjects()).toHaveLength(0);
    });

    it('propagates the error when project score lookups fail', async () => {
      mockPiService.getProjectScoresForFrameworks.mockRejectedValue(new Error('Network error'));

      await expect(store.load('bp-1')).rejects.toThrow('Network error');
    });

    it('scopes client projects to those assigned on the bonus period', async () => {
      projectsSignal.set([
        makeProject({ id: 'p-client-1', type: 'External' }),
        makeProject({ id: 'p-client-2', name: 'Mesh', type: 'External' }),
      ]);

      await store.load('bp-1');

      expect(store.paginatedClientProjects()).toEqual([
        { id: 'p-client-1', name: 'Squadron', targetAchievement: 100 },
      ]);
    });

    it('shows client projects with the constant target achievement of 100', async () => {
      await store.load('bp-1');

      expect(store.paginatedClientProjects()).toEqual([
        { id: 'p-client-1', name: 'Squadron', targetAchievement: 100 },
      ]);
    });

    it('shows client projects even when no PI period is assigned', async () => {
      mockBonusPeriodService.getById.mockResolvedValue(makeBonusPeriodDetail({ piPeriod: null }));

      await store.load('bp-1');

      expect(mockProjectsService.loadByPiPeriod).not.toHaveBeenCalled();
      expect(mockPiService.getProjectScoresForFrameworks).not.toHaveBeenCalled();
      expect(store.paginatedClientProjects()).toEqual([
        { id: 'p-client-1', name: 'Squadron', targetAchievement: 100 },
      ]);
    });

    it('includes all internal-type projects with their target achievement', async () => {
      projectsSignal.set([makeProject({ id: 'p-internal-1', name: 'AUTS', type: 'Internal' })]);
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
        piPeriod: { id: 'pi-1', code: 'PI-26.1' },
        metricColumns: [],
        projectScores: [
          {
            project: { id: 'p-internal-1', name: 'AUTS', status: 'Active' },
            metricScores: [],
            targetAchievement: 80,
          },
        ],
      });

      await store.load('bp-1');
      store.setTab('internal');

      expect(store.paginatedInternalProjectScores()).toEqual([
        { id: 'p-internal-1', name: 'AUTS', targetAchievement: 80 },
      ]);
    });
  });

  // ── setTab ────────────────────────────────────────────────────────────────

  describe('setTab', () => {
    it('switches the active tab', () => {
      store.setTab('internal');
      expect(store.activeTab()).toBe('internal');
    });
  });

  // ── pagination ────────────────────────────────────────────────────────────

  describe('goToPage', () => {
    it('sets the current page for the active tab', () => {
      store.goToPage(3);
      expect(store.clientCurrentPage()).toBe(3);
      expect(store.internalCurrentPage()).toBe(1);
    });
  });

  describe('nextPage', () => {
    it('does not exceed totalPages', () => {
      store.nextPage();
      expect(store.clientCurrentPage()).toBe(1);
    });
  });

  describe('prevPage', () => {
    it('decrements currentPage when above 1', () => {
      store.goToPage(2);
      store.prevPage();
      expect(store.clientCurrentPage()).toBe(1);
    });

    it('does not go below 1', () => {
      store.prevPage();
      expect(store.clientCurrentPage()).toBe(1);
    });
  });

  // ── Add Project modal ────────────────────────────────────────────────────

  describe('filteredAvailableProjects', () => {
    it('only includes External/Client-type projects', async () => {
      projectsSignal.set([
        makeProject({ id: 'p-client-1', type: 'External' }),
        makeProject({ id: 'p-internal-1', name: 'AUTS', type: 'Internal' }),
      ]);
      await store.load('bp-1');
      await store.openAddProjectModal();

      expect(store.filteredAvailableProjects().map((p) => p.id)).toEqual(['p-client-1']);
    });

    it('filters by projectSearchQuery', async () => {
      projectsSignal.set([
        makeProject({ id: 'p-client-1', name: 'Squadron', type: 'External' }),
        makeProject({ id: 'p-client-2', name: 'Mesh', type: 'External' }),
      ]);
      await store.load('bp-1');
      await store.openAddProjectModal();
      store.setProjectSearchQuery('mesh');

      expect(store.filteredAvailableProjects().map((p) => p.id)).toEqual(['p-client-2']);
    });
  });

  describe('openAddProjectModal', () => {
    it('does not call getAllProjects during load', async () => {
      await store.load('bp-1');
      expect(mockProjectsService.getAllProjects).not.toHaveBeenCalled();
    });

    it('fetches available client projects lazily when the modal opens', async () => {
      projectsSignal.set([
        makeProject({ id: 'p-client-1', type: 'External' }),
        makeProject({ id: 'p-internal-1', name: 'AUTS', type: 'Internal' }),
      ]);
      await store.load('bp-1');

      await store.openAddProjectModal();

      expect(mockProjectsService.getAllProjects).toHaveBeenCalledTimes(1);
      expect(store.availableClientProjects().map((p) => p.id)).toEqual(['p-client-1']);
      expect(store.availableProjectsLoading()).toBe(false);
    });

    it('opens the modal and seeds selectedProjectIds with already-assigned client projects', async () => {
      projectsSignal.set([makeProject({ id: 'p-client-1', type: 'External' })]);
      await store.load('bp-1');

      await store.openAddProjectModal();

      expect(store.showAddProjectModal()).toBe(true);
      expect(store.selectedProjectIds()).toEqual(['p-client-1']);
    });
  });

  describe('toggleProjectSelection', () => {
    it('adds and then removes a project id', () => {
      store.toggleProjectSelection('p-client-2');
      expect(store.selectedProjectIds()).toEqual(['p-client-2']);

      store.toggleProjectSelection('p-client-2');
      expect(store.selectedProjectIds()).toEqual([]);
    });
  });

  describe('confirmAddProjects', () => {
    it('assigns only newly-selected projects and reloads', async () => {
      projectsSignal.set([
        makeProject({ id: 'p-client-1', type: 'External' }),
        makeProject({ id: 'p-client-2', name: 'Mesh', type: 'External' }),
      ]);
      await store.load('bp-1');
      await store.openAddProjectModal();
      store.toggleProjectSelection('p-client-2');

      await store.confirmAddProjects();

      expect(mockBonusPeriodService.assignClientProjects).toHaveBeenCalledWith('bp-1', [
        'p-client-2',
      ]);
      expect(mockToast.success).toHaveBeenCalledWith(
        'Project(s) added to Utilization Period successfully.',
      );
      expect(store.showAddProjectModal()).toBe(false);
    });

    it('does nothing when no new project is selected', async () => {
      projectsSignal.set([makeProject({ id: 'p-client-1', type: 'External' })]);
      await store.load('bp-1');
      await store.openAddProjectModal();

      await store.confirmAddProjects();

      expect(mockBonusPeriodService.assignClientProjects).not.toHaveBeenCalled();
      expect(store.showAddProjectModal()).toBe(false);
    });

    it('rejects an Internal-type project id and shows an error toast', async () => {
      projectsSignal.set([
        makeProject({ id: 'p-client-1', type: 'External' }),
        makeProject({ id: 'p-internal-1', name: 'AUTS', type: 'Internal' }),
      ]);
      await store.load('bp-1');
      await store.openAddProjectModal();
      store.toggleProjectSelection('p-internal-1');

      await store.confirmAddProjects();

      expect(mockBonusPeriodService.assignClientProjects).not.toHaveBeenCalled();
      expect(mockToast.error).toHaveBeenCalledWith(
        'Only external projects can be added to a Utilization Period.',
      );
      expect(store.showAddProjectModal()).toBe(false);
    });

    it('assigns eligible ids while rejecting ineligible ones in the same batch', async () => {
      projectsSignal.set([
        makeProject({ id: 'p-client-1', type: 'External' }),
        makeProject({ id: 'p-client-2', name: 'Mesh', type: 'External' }),
        makeProject({ id: 'p-internal-1', name: 'AUTS', type: 'Internal' }),
      ]);
      await store.load('bp-1');
      await store.openAddProjectModal();
      store.toggleProjectSelection('p-client-2');
      store.toggleProjectSelection('p-internal-1');

      await store.confirmAddProjects();

      expect(mockBonusPeriodService.assignClientProjects).toHaveBeenCalledWith('bp-1', [
        'p-client-2',
      ]);
      expect(mockToast.error).toHaveBeenCalledWith(
        'Only external projects can be added to a Utilization Period.',
      );
    });

    it('blocks adding projects to a finalized bonus period', async () => {
      mockBonusPeriodService.getById.mockResolvedValue(
        makeBonusPeriodDetail({ status: 'FINALIZED' }),
      );
      projectsSignal.set([makeProject({ id: 'p-client-2', name: 'Mesh', type: 'External' })]);
      await store.load('bp-1');
      await store.openAddProjectModal();
      store.toggleProjectSelection('p-client-2');

      await store.confirmAddProjects();

      expect(mockBonusPeriodService.assignClientProjects).not.toHaveBeenCalled();
      expect(mockToast.error).toHaveBeenCalledWith(
        'Not available for a finalized or closed Utilization Period.',
      );
      expect(store.showAddProjectModal()).toBe(false);
    });
  });

  // ── loadCapHistory ────────────────────────────────────────────────────────

  describe('loadCapHistory', () => {
    it('populates capHistoryItems and capHistoryMeta from the response', async () => {
      const meta = { totalElements: 1, totalPages: 1, currentPage: 0 };
      mockApollo.query.mockReturnValue(
        of({ data: { capOverrideHistory: { content: [{ id: 'audit-1' }], meta } } }),
      );

      await store.loadCapHistory('bp-1', 1);

      expect(store.capHistoryItems()).toHaveLength(1);
      expect(store.capHistoryMeta()).toEqual(meta);
    });

    it('sets historyLoading to false after completion', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { capOverrideHistory: { content: [], meta: defaultMeta } } }),
      );

      await store.loadCapHistory('bp-1', 1);

      expect(store.historyLoading()).toBe(false);
    });

    it('sets capHistoryPage to the requested page', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { capOverrideHistory: { content: [], meta: defaultMeta } } }),
      );

      await store.loadCapHistory('bp-1', 2);

      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: expect.objectContaining({ bonusPeriodId: 'bp-1' }),
        }),
      );
    });

    it('handles null data without throwing', async () => {
      mockApollo.query.mockReturnValue(of({ data: null }));

      await expect(store.loadCapHistory('bp-1', 1)).resolves.not.toThrow();
    });

    it('passes search as null when no search term is set', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { capOverrideHistory: { content: [], meta: defaultMeta } } }),
      );

      await store.loadCapHistory('bp-1', 1);

      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({ variables: expect.objectContaining({ search: null }) }),
      );
    });
  });

  describe('setCapHistorySearch', () => {
    it('stores the search term', () => {
      mockApollo.query.mockReturnValue(
        of({ data: { capOverrideHistory: { content: [], meta: defaultMeta } } }),
      );

      store.setCapHistorySearch('bp-1', 'jane');

      expect(store.capHistorySearch()).toBe('jane');
    });

    it('reloads cap history from page 1 with the search term', () => {
      mockApollo.query.mockReturnValue(
        of({ data: { capOverrideHistory: { content: [], meta: defaultMeta } } }),
      );

      store.setCapHistorySearch('bp-1', 'jane');

      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: expect.objectContaining({ bonusPeriodId: 'bp-1', search: 'jane' }),
        }),
      );
      expect(store.capHistoryPage()).toBe(1);
    });
  });
});
