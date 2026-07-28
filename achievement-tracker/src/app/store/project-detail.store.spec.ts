import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ProjectDetailStore } from './project-detail.store';
import { ProjectsService } from '@core/services/resources/projects.service';
import { EmployeesService } from '@core/services/resources/employees.service';
import { MOCK_STAKEHOLDER_POOL } from '@core/data/resource.data';
import type { Project, ProjectPiHistoryItem } from '@core/types/project.types';
import type { Assignment } from '@core/types/resource.types';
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
  bonusEligibility: 'Client',
  status: 'Active',
  ...overrides,
});

const makeAssignment = (overrides: Partial<Assignment> = {}): Assignment => ({
  id: 'a-1',
  employee: { id: 'e-1' },
  project: { id: 'p-1', name: 'Acme App' },
  startDate: null,
  endDate: null,
  capacity: 100,
  status: 'ACTIVE',
  billabilityStatus: null,
  ...overrides,
});

describe('ProjectDetailStore', () => {
  let store: InstanceType<typeof ProjectDetailStore>;
  let projectsSignal: ReturnType<typeof signal<Project[]>>;
  let piHistorySignal: ReturnType<typeof signal<ProjectPiHistoryItem[]>>;
  let assignmentsSignal: ReturnType<typeof signal<Assignment[]>>;
  let mockProjectsService: {
    projects: ReturnType<typeof signal<Project[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    piHistory: ReturnType<typeof signal<ProjectPiHistoryItem[]>>;
    piHistoryLoading: ReturnType<typeof signal<boolean>>;
    ensureProjectsLoaded: ReturnType<typeof vi.fn>;
    loadPiHistory: ReturnType<typeof vi.fn>;
  };
  let mockEmployeesService: {
    assignments: ReturnType<typeof signal<Assignment[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    projectsSignal = signal<Project[]>([makeProject()]);
    piHistorySignal = signal<ProjectPiHistoryItem[]>([]);
    assignmentsSignal = signal<Assignment[]>([]);

    mockProjectsService = {
      projects: projectsSignal,
      loading: signal(false),
      piHistory: piHistorySignal,
      piHistoryLoading: signal(false),
      ensureProjectsLoaded: vi.fn().mockResolvedValue(undefined),
      loadPiHistory: vi.fn().mockResolvedValue(undefined),
    };
    mockEmployeesService = {
      assignments: assignmentsSignal,
      loading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      providers: [
        ProjectDetailStore,
        { provide: ProjectsService, useValue: mockProjectsService },
        { provide: EmployeesService, useValue: mockEmployeesService },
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

    it('defaults selectedStakeholderIds to an empty set', () => {
      expect(store.selectedStakeholderIds().size).toBe(0);
    });
  });

  describe('load()', () => {
    it('sets projectId and triggers all three loads', async () => {
      await store.load('p-1');
      expect(store.projectId()).toBe('p-1');
      expect(mockProjectsService.ensureProjectsLoaded).toHaveBeenCalled();
      expect(mockProjectsService.loadPiHistory).toHaveBeenCalledWith('p-1');
      expect(mockEmployeesService.load).toHaveBeenCalled();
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

  describe('employeesOnboardCount computed', () => {
    it('counts distinct active employees assigned to the project', async () => {
      assignmentsSignal.set([
        makeAssignment({ employee: { id: 'e-1' } }),
        makeAssignment({ id: 'a-2', employee: { id: 'e-2' } }),
        makeAssignment({ id: 'a-3', employee: { id: 'e-1' } }),
      ]);
      await store.load('p-1');
      expect(store.employeesOnboardCount()).toBe(2);
    });

    it('excludes non-active assignments', async () => {
      assignmentsSignal.set([makeAssignment({ status: 'COMPLETED' })]);
      await store.load('p-1');
      expect(store.employeesOnboardCount()).toBe(0);
    });

    it('excludes assignments for other projects', async () => {
      assignmentsSignal.set([makeAssignment({ project: { id: 'p-2', name: 'Other' } })]);
      await store.load('p-1');
      expect(store.employeesOnboardCount()).toBe(0);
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

    it('applyStakeholders updates selectedStakeholderIds and closes the modal', () => {
      store.openStakeholdersModal();
      const newSelection = new Set([MOCK_STAKEHOLDER_POOL[9].id]);
      store.applyStakeholders(newSelection);
      expect(store.selectedStakeholderIds()).toEqual(newSelection);
      expect(store.stakeholdersModalOpen()).toBe(false);
    });

    it('stakeholders computed reflects selectedStakeholderIds', () => {
      store.applyStakeholders(new Set([MOCK_STAKEHOLDER_POOL[0].id]));
      expect(store.stakeholders()).toHaveLength(1);
      expect(store.stakeholders()[0].id).toBe(MOCK_STAKEHOLDER_POOL[0].id);
    });

    it('resets currentPage to 1 when stakeholders are re-applied', () => {
      piHistorySignal.set(makePiHistoryItems(PAGE_SIZE + 5));
      store.goToPage(2);
      store.applyStakeholders(new Set([MOCK_STAKEHOLDER_POOL[0].id]));
      expect(store.currentPage()).toBe(1);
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
