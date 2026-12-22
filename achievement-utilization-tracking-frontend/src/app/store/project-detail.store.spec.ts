import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ProjectDetailStore } from './project-detail.store';
import {
  AssignmentNotFoundError,
  ProjectsService,
} from '@core/services/resources/projects.service';
import { EmployeesService } from '@core/services/resources/employees.service';
import { StakeholdersService } from '@core/services/resources/stakeholders.service';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import type { Project, ProjectPiHistoryItem, Stakeholder } from '@core/types/project.types';
import { MIN_ITEMS_TO_PAGINATE, PAGE_SIZE } from '@helpers/pagination.utils';

const makePiHistoryItems = (count: number): ProjectPiHistoryItem[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `pi-${i}`,
    code: `PI-${i}`,
    status: 'ONGOING',
  }));

const makeProject = (overrides: Partial<Project> = {}): Project => ({
  id: 'p-1',
  name: 'Acme App',
  clientName: 'Acme Corp',
  type: 'External',
  status: 'Active',
  ...overrides,
});

const makeStakeholder = (overrides: Partial<Stakeholder> = {}): Stakeholder => ({
  id: 's-1',
  name: 'Jane Client',
  email: 'jane@client.com',
  projectIds: [],
  ...overrides,
});

describe('ProjectDetailStore', () => {
  let store: InstanceType<typeof ProjectDetailStore>;
  let projectsSignal: ReturnType<typeof signal<Project[]>>;
  let piHistorySignal: ReturnType<typeof signal<ProjectPiHistoryItem[]>>;
  let mockProjectsService: {
    projects: ReturnType<typeof signal<Project[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    piHistory: ReturnType<typeof signal<ProjectPiHistoryItem[]>>;
    piHistoryLoading: ReturnType<typeof signal<boolean>>;
    activeFramework: ReturnType<typeof signal<{ id: string; name: string } | null>>;
    loadProjectDetail: ReturnType<typeof vi.fn>;
    getFrameworkAssignments: ReturnType<typeof vi.fn>;
    getAssignmentScores: ReturnType<typeof vi.fn>;
    getReplacedFrameworkScores: ReturnType<typeof vi.fn>;
  };
  let frameworksSignal: ReturnType<typeof signal<{ id: string; name: string }[]>>;
  let mockEmployeesService: {
    getActiveAssignmentEmployeeCount: ReturnType<typeof vi.fn>;
  };
  let stakeholdersSignal: ReturnType<typeof signal<Stakeholder[]>>;
  let mockStakeholdersService: {
    stakeholders: ReturnType<typeof signal<Stakeholder[]>>;
    load: ReturnType<typeof vi.fn>;
    attachToProjects: ReturnType<typeof vi.fn>;
    detachFromProjects: ReturnType<typeof vi.fn>;
  };

  let activeFrameworkSignal: ReturnType<typeof signal<{ id: string; name: string } | null>>;

  beforeEach(() => {
    activeFrameworkSignal = signal(null);
    projectsSignal = signal<Project[]>([makeProject()]);
    piHistorySignal = signal<ProjectPiHistoryItem[]>([]);
    stakeholdersSignal = signal<Stakeholder[]>([]);

    mockProjectsService = {
      projects: projectsSignal,
      loading: signal(false),
      piHistory: piHistorySignal,
      piHistoryLoading: signal(false),
      activeFramework: activeFrameworkSignal,
      loadProjectDetail: vi.fn().mockResolvedValue(undefined),
      getFrameworkAssignments: vi.fn().mockResolvedValue([]),
      getAssignmentScores: vi.fn().mockResolvedValue(null),
      getReplacedFrameworkScores: vi.fn().mockResolvedValue([]),
    };
    frameworksSignal = signal([]);
    mockEmployeesService = {
      getActiveAssignmentEmployeeCount: vi.fn().mockResolvedValue(0),
    };
    mockStakeholdersService = {
      stakeholders: stakeholdersSignal,
      load: vi.fn().mockResolvedValue(undefined),
      attachToProjects: vi.fn().mockResolvedValue(true),
      detachFromProjects: vi.fn().mockResolvedValue(true),
    };

    TestBed.configureTestingModule({
      providers: [
        ProjectDetailStore,
        { provide: ProjectsService, useValue: mockProjectsService },
        { provide: EmployeesService, useValue: mockEmployeesService },
        { provide: StakeholdersService, useValue: mockStakeholdersService },
        { provide: ScoringFrameworksService, useValue: { frameworks: frameworksSignal } },
      ],
    });
    store = TestBed.inject(ProjectDetailStore);
  });

  afterEach(() => vi.clearAllMocks());

  describe('initial state', () => {
    it('defaults activeTab to programIncrement', () => {
      expect(store.activeTab()).toBe('programIncrement');
    });

    it('defaults stakeholdersModalOpen to false', () => {
      expect(store.stakeholdersModalOpen()).toBe(false);
    });
  });

  describe('framework history', () => {
    const assignment = (id: string, frameworkId: string, assignedAt: string) => ({
      id,
      piPeriodId: 'pi-0',
      frameworkId,
      assignedBy: 'Ama Mensah',
      assignedAt,
      endedAt: null,
      isCurrent: true,
    });

    it('reads the assignments made to the project when it loads', async () => {
      await store.load('p-1');
      expect(mockProjectsService.getFrameworkAssignments).toHaveBeenCalledWith('p-1');
    });

    it('lists each framework the project was scored with, named from the frameworks list', async () => {
      piHistorySignal.set(makePiHistoryItems(1));
      frameworksSignal.set([
        { id: 'fw-1', name: 'Framework v1' },
        { id: 'fw-2', name: 'Framework v2' },
      ]);
      mockProjectsService.getFrameworkAssignments.mockResolvedValue([
        assignment('e2', 'fw-2', '2025-11-01T09:00:00'),
        assignment('e1', 'fw-1', '2025-10-12T09:00:00'),
      ]);

      await store.load('p-1');

      expect(store.piHistory().map((r) => [r.code, r.framework, r.isCurrent])).toEqual([
        ['PI-0', 'Framework v2', true],
        ['PI-0', 'Framework v1', false],
      ]);
    });

    it('names a framework that is no longer listed', async () => {
      piHistorySignal.set(makePiHistoryItems(1));
      mockProjectsService.getFrameworkAssignments.mockResolvedValue([
        assignment('e1', 'fw-gone', '2025-10-12T09:00:00'),
      ]);

      await store.load('p-1');

      expect(store.piHistory()[0].framework).toBe('Unknown framework');
    });

    it('still lists the PIs when the project has no framework history', async () => {
      piHistorySignal.set(makePiHistoryItems(2));

      await store.load('p-1');

      expect(store.piHistory().map((r) => r.framework)).toEqual(['—', '—']);
    });
  });

  describe('assignment card', () => {
    const assignment = (id: string, frameworkId: string, assignedAt: string) => ({
      id,
      piPeriodId: 'pi-0',
      frameworkId,
      assignedBy: 'Ama Mensah',
      assignedAt,
      endedAt: null,
      isCurrent: true,
    });
    const SCORES = {
      metrics: [{ id: 'm1', name: 'Quality', weight: 1, achievedScore: 4 }],
      targetAchievement: 4,
      targetComputedAt: null,
    };
    const rowOf = (id: string) => {
      const row = store.piHistory().find((r) => r.id === id);
      if (!row) throw new Error('no row ' + id);
      return row;
    };

    beforeEach(async () => {
      piHistorySignal.set(makePiHistoryItems(2));
      mockProjectsService.getAssignmentScores.mockResolvedValue(SCORES);
      mockProjectsService.getFrameworkAssignments.mockResolvedValue([
        assignment('e2', 'fw-2', '2025-11-01T09:00:00'),
        assignment('e1', 'fw-1', '2025-10-12T09:00:00'),
      ]);
      await store.load('p-1');
    });

    it('loads the scores of the opened row from its own PI and framework', async () => {
      await store.openAssignment(rowOf('e2'));

      expect(mockProjectsService.getAssignmentScores).toHaveBeenCalledWith('p-1', 'pi-0', 'fw-2');
      expect(store.selectedAssignment()?.id).toBe('e2');
      expect(store.assignmentScoresStatus()).toBe('loaded');
      expect(store.assignmentScores()).toEqual(SCORES);
    });

    it('is loading until the scores arrive', async () => {
      let resolve: (value: unknown) => void = () => undefined;
      mockProjectsService.getAssignmentScores.mockReturnValue(
        new Promise((r) => {
          resolve = r;
        }),
      );

      const opening = store.openAssignment(rowOf('e2'));
      expect(store.assignmentScoresStatus()).toBe('loading');

      resolve(SCORES);
      await opening;
      expect(store.assignmentScoresStatus()).toBe('loaded');
    });

    it('loads the scores a replaced assignment had when it was replaced', async () => {
      await store.openAssignment(rowOf('e1'));

      expect(mockProjectsService.getAssignmentScores).toHaveBeenCalledWith('p-1', 'pi-0', 'fw-1');
      expect(store.selectedAssignment()?.replaced).toBe(true);
      expect(store.assignmentScoresStatus()).toBe('loaded');
      expect(store.assignmentScores()).toEqual(SCORES);
    });

    it('hands the frameworks replaced in a PI to its current row', async () => {
      const replaced = {
        id: 's1',
        piPeriodId: 'pi-0',
        frameworkId: 'fw-old',
        frameworkName: 'Old Framework',
        replacedAt: '2025-11-02T12:00:00',
        scores: { ...SCORES, targetAchievement: 91.2 },
      };
      mockProjectsService.getReplacedFrameworkScores.mockResolvedValue([replaced]);
      await store.load('p-1');

      expect(mockProjectsService.getReplacedFrameworkScores).toHaveBeenLastCalledWith('p-1', [
        'pi-0',
        'pi-1',
      ]);
      expect(store.piHistory().find((r) => r.id === 'e2')?.replacements).toEqual([replaced]);
      expect(store.piHistory()).toHaveLength(3);
    });

    it('reports an error when the scores cannot be loaded', async () => {
      mockProjectsService.getAssignmentScores.mockRejectedValue(new Error('Forbidden'));

      await store.openAssignment(rowOf('e2'));

      expect(store.assignmentScoresStatus()).toBe('error');
      expect(store.assignmentScores()).toBeNull();
    });

    it('reports not-found, not an error, when the backend has no such assignment', async () => {
      mockProjectsService.getAssignmentScores.mockRejectedValue(
        new AssignmentNotFoundError('Project p-1 is not in PI period pi-0'),
      );

      await store.openAssignment(rowOf('e2'));

      expect(store.assignmentScoresStatus()).toBe('not-found');
      expect(store.assignmentScores()).toBeNull();
    });

    it('never shows the scores of a previously opened row', async () => {
      let resolveFirst: (value: unknown) => void = () => undefined;
      mockProjectsService.getAssignmentScores
        .mockReturnValueOnce(
          new Promise((r) => {
            resolveFirst = r;
          }),
        )
        .mockResolvedValueOnce({ ...SCORES, targetAchievement: 2 });

      const first = store.openAssignment(rowOf('e2'));
      await store.openAssignment(rowOf('e2'));
      resolveFirst(SCORES);
      await first;

      expect(store.assignmentScores()?.targetAchievement).toBe(2);
    });

    it('clears the card on close', async () => {
      await store.openAssignment(rowOf('e2'));

      store.closeAssignment();

      expect(store.selectedAssignment()).toBeNull();
      expect(store.assignmentScores()).toBeNull();
      expect(store.assignmentScoresStatus()).toBe('idle');
    });
  });

  describe('active framework', () => {
    const framework = { id: 'fw-1', name: 'Delivery Framework' };

    beforeEach(async () => {
      await store.load('p-1');
    });

    it('is the framework the backend reports for the project in its ongoing PI', () => {
      activeFrameworkSignal.set(framework);
      expect(store.activeFramework()).toEqual(framework);
    });

    it('is null when the backend reports no framework', () => {
      expect(store.activeFramework()).toBeNull();
    });

    it('opens and closes the framework modal on the active framework', () => {
      activeFrameworkSignal.set(framework);
      store.openFrameworkModal();
      expect(store.viewingFrameworkId()).toBe('fw-1');
      store.closeFrameworkModal();
      expect(store.viewingFrameworkId()).toBeNull();
    });

    it('does not open the framework modal when there is no active framework', () => {
      store.openFrameworkModal();
      expect(store.viewingFrameworkId()).toBeNull();
    });
  });

  describe('load()', () => {
    it('sets projectId and triggers all loads', async () => {
      await store.load('p-1');
      expect(store.projectId()).toBe('p-1');
      expect(mockProjectsService.loadProjectDetail).toHaveBeenCalledWith('p-1');
      expect(mockEmployeesService.getActiveAssignmentEmployeeCount).toHaveBeenCalledWith('p-1');
      expect(mockStakeholdersService.load).toHaveBeenCalled();
    });

    it('does not reload stakeholders when they are already present', async () => {
      stakeholdersSignal.set([makeStakeholder()]);
      await store.load('p-1');
      expect(mockStakeholdersService.load).not.toHaveBeenCalled();
    });
  });

  describe('project computed', () => {
    it('finds the project matching projectId', async () => {
      await store.load('p-1');
      expect(store.project()?.name).toBe('Acme App');
    });

    it('is undefined when no project matches', async () => {
      await store.load('missing');
      expect(store.project()).toBeUndefined();
    });
  });

  describe('employeesOnboardCount', () => {
    it('defaults to 0 before load', () => {
      expect(store.employeesOnboardCount()).toBe(0);
    });

    it('is populated from the scoped assignment-count query for the loaded project', async () => {
      mockEmployeesService.getActiveAssignmentEmployeeCount.mockResolvedValue(2);
      await store.load('p-1');
      expect(mockEmployeesService.getActiveAssignmentEmployeeCount).toHaveBeenCalledWith('p-1');
      expect(store.employeesOnboardCount()).toBe(2);
    });
  });

  describe('setActiveTab()', () => {
    it('updates activeTab', () => {
      store.setActiveTab('stakeholders');
      expect(store.activeTab()).toBe('stakeholders');
    });
  });

  describe('stakeholders modal', () => {
    it('openStakeholdersModal sets stakeholdersModalOpen to true', () => {
      store.openStakeholdersModal();
      expect(store.stakeholdersModalOpen()).toBe(true);
    });

    it('closeStakeholdersModal sets stakeholdersModalOpen to false', () => {
      store.openStakeholdersModal();
      store.closeStakeholdersModal();
      expect(store.stakeholdersModalOpen()).toBe(false);
    });

    it('stakeholders computed reflects those attached to the current project', async () => {
      stakeholdersSignal.set([
        makeStakeholder({ id: 's-1', projectIds: ['p-1'] }),
        makeStakeholder({ id: 's-2', projectIds: ['other-project'] }),
      ]);
      await store.load('p-1');
      expect(store.stakeholders()).toHaveLength(1);
      expect(store.stakeholders()[0].id).toBe('s-1');
    });

    it('allStakeholders exposes the full stakeholder pool regardless of attachment', () => {
      stakeholdersSignal.set([
        makeStakeholder({ id: 's-1', projectIds: ['p-1'] }),
        makeStakeholder({ id: 's-2', projectIds: [] }),
      ]);
      expect(store.allStakeholders()).toHaveLength(2);
    });

    describe('applyStakeholders()', () => {
      it('attaches newly selected stakeholders', async () => {
        stakeholdersSignal.set([makeStakeholder({ id: 's-1', projectIds: [] })]);
        await store.load('p-1');
        await store.applyStakeholders(new Set(['s-1']));
        expect(mockStakeholdersService.attachToProjects).toHaveBeenCalledWith('s-1', ['p-1']);
        expect(mockStakeholdersService.detachFromProjects).not.toHaveBeenCalled();
      });

      it('detaches deselected stakeholders', async () => {
        stakeholdersSignal.set([makeStakeholder({ id: 's-1', projectIds: ['p-1'] })]);
        await store.load('p-1');
        await store.applyStakeholders(new Set());
        expect(mockStakeholdersService.detachFromProjects).toHaveBeenCalledWith('s-1', ['p-1']);
        expect(mockStakeholdersService.attachToProjects).not.toHaveBeenCalled();
      });

      it('does nothing for stakeholders whose membership is unchanged', async () => {
        stakeholdersSignal.set([makeStakeholder({ id: 's-1', projectIds: ['p-1'] })]);
        await store.load('p-1');
        await store.applyStakeholders(new Set(['s-1']));
        expect(mockStakeholdersService.attachToProjects).not.toHaveBeenCalled();
        expect(mockStakeholdersService.detachFromProjects).not.toHaveBeenCalled();
      });

      it('closes the modal', async () => {
        await store.load('p-1');
        store.openStakeholdersModal();
        await store.applyStakeholders(new Set());
        expect(store.stakeholdersModalOpen()).toBe(false);
      });

      it('resets currentPage to 1 when stakeholders are re-applied', async () => {
        piHistorySignal.set(makePiHistoryItems(PAGE_SIZE + 5));
        await store.load('p-1');
        store.goToPage(2);
        await store.applyStakeholders(new Set());
        expect(store.currentPage()).toBe(1);
      });
    });
  });

  describe('pagination', () => {
    it('defaults currentPage to 1', () => {
      expect(store.currentPage()).toBe(1);
    });

    it('paginates the active tab data using PAGE_SIZE', () => {
      piHistorySignal.set(makePiHistoryItems(PAGE_SIZE + 5));
      expect(store.activeTableTotalItems()).toBe(PAGE_SIZE + 5);
      expect(store.activeTableTotalPages()).toBe(2);
      expect(store.activeTablePaginatedItems()).toHaveLength(PAGE_SIZE);
    });

    it('goToPage moves to the given page', () => {
      piHistorySignal.set(makePiHistoryItems(PAGE_SIZE + 5));
      store.goToPage(2);
      expect(store.currentPage()).toBe(2);
      expect(store.activeTablePaginatedItems()).toHaveLength(5);
    });

    it('nextPage does not exceed totalPages', () => {
      piHistorySignal.set(makePiHistoryItems(PAGE_SIZE + 5));
      store.goToPage(2);
      store.nextPage();
      expect(store.currentPage()).toBe(2);
    });

    it('prevPage does not go below 1', () => {
      store.prevPage();
      expect(store.currentPage()).toBe(1);
    });

    it('resets currentPage to 1 when the active tab changes', () => {
      piHistorySignal.set(makePiHistoryItems(PAGE_SIZE + 5));
      store.goToPage(2);
      store.setActiveTab('stakeholders');
      expect(store.currentPage()).toBe(1);
    });

    it('hides pagination when the active list has MIN_ITEMS_TO_PAGINATE items or fewer', () => {
      piHistorySignal.set(makePiHistoryItems(MIN_ITEMS_TO_PAGINATE));
      expect(store.showPagination()).toBe(false);
    });

    it('shows pagination when the active list exceeds MIN_ITEMS_TO_PAGINATE', () => {
      piHistorySignal.set(makePiHistoryItems(MIN_ITEMS_TO_PAGINATE + 1));
      expect(store.showPagination()).toBe(true);
    });
  });
});
