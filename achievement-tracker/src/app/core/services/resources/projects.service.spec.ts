import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { ProjectsService } from './projects.service';
import { ToastService } from '@core/services/toast/toast.service';

const makeRaw = (overrides: Record<string, unknown> = {}) => ({
  id: 'p-1',
  name: 'Test Project',
  clientName: 'ACME',
  type: 'CLIENT',
  bonusEligibility: 'CLIENT',
  status: 'ACTIVE',
  ...overrides,
});

const makeQueryResult = (content: unknown[] = []) => of({ data: { projects: { content } } });

describe('ProjectsService', () => {
  let svc: ProjectsService;
  let mockApollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };
  let mockToast: { error: ReturnType<typeof vi.fn>; success: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockApollo = {
      query: vi.fn().mockReturnValue(makeQueryResult()),
      mutate: vi.fn().mockReturnValue(of({ data: {} })),
    };
    mockToast = { error: vi.fn(), success: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        ProjectsService,
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    svc = TestBed.inject(ProjectsService);
  });

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  // ── initial state ───────────────────────────────────────────────────────────

  it('starts with no projects', () => {
    expect(svc.projects()).toHaveLength(0);
  });

  it('starts not loading', () => {
    expect(svc.loading()).toBe(false);
  });

  it('starts with empty searchQuery', () => {
    expect(svc.searchQuery()).toBe('');
  });

  it('starts with empty typeFilter', () => {
    expect(svc.typeFilter()).toBe('');
  });

  it('starts with no selectedProject', () => {
    expect(svc.selectedProject()).toBeNull();
  });

  it('starts with no open bonus menu', () => {
    expect(svc.openMenuProjectId()).toBeNull();
  });

  // ── load() ──────────────────────────────────────────────────────────────────

  describe('load()', () => {
    it('populates projects from the query result', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw()]));
      await svc.load();
      expect(svc.projects()).toHaveLength(1);
      expect(svc.projects()[0].name).toBe('Test Project');
    });

    it('sets loading to false after success', async () => {
      await svc.load();
      expect(svc.loading()).toBe(false);
    });

    it('shows error toast on failure', async () => {
      mockApollo.query.mockReturnValue(of(null).pipe());
      mockApollo.query.mockImplementation(() => {
        throw new Error('network error');
      });
      await svc.load();
      expect(mockToast.error).toHaveBeenCalledWith('Failed to load projects.');
    });

    it('sets loading to false after failure', async () => {
      mockApollo.query.mockImplementation(() => {
        throw new Error('err');
      });
      await svc.load();
      expect(svc.loading()).toBe(false);
    });

    it('does nothing when data is null', async () => {
      mockApollo.query.mockReturnValue(of({ data: null }));
      await svc.load();
      expect(svc.projects()).toHaveLength(0);
    });

    it('passes type as uppercase in the query variables', async () => {
      await svc.load('client');
      const calledVars = mockApollo.query.mock.calls[0][0].variables;
      expect(calledVars.input.type).toBe('CLIENT');
    });

    it('omits type from variables when not provided', async () => {
      await svc.load();
      const calledVars = mockApollo.query.mock.calls[0][0].variables;
      expect(calledVars.input.type).toBeUndefined();
    });
  });

  // ── mapProject() (tested via load) ─────────────────────────────────────────

  describe('mapProject()', () => {
    it('maps CLIENT type to Client', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ type: 'CLIENT' })]));
      await svc.load();
      expect(svc.projects()[0].type).toBe('Client');
    });

    it('maps non-CLIENT type to Internal', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ type: 'INTERNAL' })]));
      await svc.load();
      expect(svc.projects()[0].type).toBe('Internal');
    });

    it('maps ACTIVE status to Active', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ status: 'ACTIVE' })]));
      await svc.load();
      expect(svc.projects()[0].status).toBe('Active');
    });

    it('maps Active status to Active', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ status: 'Active' })]));
      await svc.load();
      expect(svc.projects()[0].status).toBe('Active');
    });

    it('maps other statuses to Inactive', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ status: 'INACTIVE' })]));
      await svc.load();
      expect(svc.projects()[0].status).toBe('Inactive');
    });

    it('maps CLIENT bonusEligibility to Client', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ bonusEligibility: 'CLIENT' })]));
      await svc.load();
      expect(svc.projects()[0].bonusEligibility).toBe('Client');
    });

    it('maps INTERNAL_APPROVED bonusEligibility correctly', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw({ bonusEligibility: 'INTERNAL_APPROVED' })]),
      );
      await svc.load();
      expect(svc.projects()[0].bonusEligibility).toBe('Internal Approved');
    });

    it('falls back to Client for unknown bonusEligibility', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ bonusEligibility: 'UNKNOWN' })]));
      await svc.load();
      expect(svc.projects()[0].bonusEligibility).toBe('Client');
    });

    it('maps null clientName to undefined', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ clientName: null })]));
      await svc.load();
      expect(svc.projects()[0].clientName).toBeUndefined();
    });
  });

  // ── loadByPiPeriod() ────────────────────────────────────────────────────────

  describe('loadByPiPeriod()', () => {
    it('loads projects for a given PI period', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw()]));
      await svc.loadByPiPeriod('pi-123');
      expect(svc.projects()).toHaveLength(1);
    });

    it('uses network-only fetch policy', async () => {
      await svc.loadByPiPeriod('pi-123');
      const opts = mockApollo.query.mock.calls[0][0];
      expect(opts.fetchPolicy).toBe('network-only');
    });

    it('passes periodId in the filter variable', async () => {
      await svc.loadByPiPeriod('pi-999');
      const vars = mockApollo.query.mock.calls[0][0].variables;
      expect(vars.input.filter.periodId).toBe('pi-999');
    });

    it('shows error toast on failure', async () => {
      mockApollo.query.mockImplementation(() => {
        throw new Error('err');
      });
      await svc.loadByPiPeriod('pi-1');
      expect(mockToast.error).toHaveBeenCalledWith('Failed to load projects for this PI.');
    });

    it('sets loading to false after success', async () => {
      await svc.loadByPiPeriod('pi-1');
      expect(svc.loading()).toBe(false);
    });

    it('does nothing when data is null', async () => {
      mockApollo.query.mockReturnValue(of({ data: null }));
      await svc.loadByPiPeriod('pi-1');
      expect(svc.projects()).toHaveLength(0);
    });
  });

  // ── getAllProjects() ────────────────────────────────────────────────────────

  describe('getAllProjects()', () => {
    it('returns mapped projects', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw()]));
      const result = await svc.getAllProjects();
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('p-1');
    });

    it('returns empty array when data is null', async () => {
      mockApollo.query.mockReturnValue(of({ data: null }));
      const result = await svc.getAllProjects();
      expect(result).toEqual([]);
    });

    it('returns empty array and shows error toast on failure', async () => {
      mockApollo.query.mockImplementation(() => {
        throw new Error('err');
      });
      const result = await svc.getAllProjects();
      expect(result).toEqual([]);
      expect(mockToast.error).toHaveBeenCalledWith('Failed to fetch projects.');
    });
  });

  // ── updateBonusEligibility() ────────────────────────────────────────────────

  describe('updateBonusEligibility()', () => {
    it('updates the matching project in the list', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw()]));
      await svc.load();
      mockApollo.mutate.mockReturnValue(
        of({
          data: {
            updateProjectBonusEligibility: {
              id: 'p-1',
              bonusEligibility: 'INTERNAL_APPROVED',
            },
          },
        }),
      );
      await svc.updateBonusEligibility('p-1', 'Internal Approved');
      expect(svc.projects()[0].bonusEligibility).toBe('Internal Approved');
    });

    it('shows error toast on mutation failure', async () => {
      mockApollo.mutate.mockImplementation(() => {
        throw new Error('err');
      });
      await svc.updateBonusEligibility('p-1', 'Client');
      expect(mockToast.error).toHaveBeenCalledWith('Failed to update bonus eligibility.');
    });

    it('does not update if mutation returns null data', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw()]));
      await svc.load();
      mockApollo.mutate.mockReturnValue(of({ data: { updateProjectBonusEligibility: null } }));
      await svc.updateBonusEligibility('p-1', 'Client');
      expect(svc.projects()[0].bonusEligibility).toBe('Client');
    });
  });

  // ── syncResources() ─────────────────────────────────────────────────────────

  describe('syncResources()', () => {
    it('calls load after a successful sync', async () => {
      await svc.syncResources();
      expect(mockApollo.query).toHaveBeenCalled();
    });

    it('shows success toast after syncing', async () => {
      await svc.syncResources();
      expect(mockToast.success).toHaveBeenCalledWith('Resources synced successfully.');
    });

    it('shows error toast on sync failure', async () => {
      mockApollo.mutate.mockImplementation(() => {
        throw new Error('err');
      });
      await svc.syncResources();
      expect(mockToast.error).toHaveBeenCalledWith('Failed to sync resources.');
    });

    it('sets loading to false after sync', async () => {
      await svc.syncResources();
      expect(svc.loading()).toBe(false);
    });
  });

  // ── onSearch() ──────────────────────────────────────────────────────────────

  describe('onSearch()', () => {
    it('updates searchQuery', () => {
      svc.onSearch('apollo');
      expect(svc.searchQuery()).toBe('apollo');
    });

    it('resets pagination to page 1', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw(), makeRaw({ id: 'p-2', name: 'B' })]),
      );
      await svc.load();
      svc.pagination.goTo(2);
      svc.onSearch('B');
      expect(svc.pagination.currentPage()).toBe(1);
    });

    it('filters projects by name', () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw({ name: 'Alpha' }), makeRaw({ id: 'p-2', name: 'Beta' })]),
      );
      void svc.load();
      svc.onSearch('alpha');
      expect(svc.filteredProjects().every((p) => p.name.toLowerCase().includes('alpha'))).toBe(
        true,
      );
    });
  });

  // ── onTypeFilter() ──────────────────────────────────────────────────────────

  describe('onTypeFilter()', () => {
    it('updates typeFilter', () => {
      svc.onTypeFilter('Client');
      expect(svc.typeFilter()).toBe('Client');
    });

    it('calls load with the filter value', async () => {
      await svc.onTypeFilter('Client');
      expect(mockApollo.query).toHaveBeenCalled();
    });
  });

  // ── openProjectDetail() / closeProjectDetail() ──────────────────────────────

  describe('openProjectDetail() / closeProjectDetail()', () => {
    it('sets selectedProject', () => {
      const project = makeRaw() as never;
      svc.openProjectDetail(project);
      expect(svc.selectedProject()).toBe(project);
    });

    it('closeProjectDetail sets selectedProject to null', () => {
      svc.openProjectDetail(makeRaw() as never);
      svc.closeProjectDetail();
      expect(svc.selectedProject()).toBeNull();
    });
  });

  // ── toggleBonusMenu() ───────────────────────────────────────────────────────

  describe('toggleBonusMenu()', () => {
    it('opens the menu for a project', () => {
      svc.toggleBonusMenu('p-1');
      expect(svc.openMenuProjectId()).toBe('p-1');
    });

    it('closes the menu when toggled twice', () => {
      svc.toggleBonusMenu('p-1');
      svc.toggleBonusMenu('p-1');
      expect(svc.openMenuProjectId()).toBeNull();
    });

    it('switches to a different project menu', () => {
      svc.toggleBonusMenu('p-1');
      svc.toggleBonusMenu('p-2');
      expect(svc.openMenuProjectId()).toBe('p-2');
    });
  });

  // ── selectBonusEligibility() ────────────────────────────────────────────────

  describe('selectBonusEligibility()', () => {
    it('closes the bonus menu after selection', () => {
      svc.toggleBonusMenu('p-1');
      svc.selectBonusEligibility('p-1', 'Client');
      expect(svc.openMenuProjectId()).toBeNull();
    });

    it('delegates to updateBonusEligibility', () => {
      svc.selectBonusEligibility('p-1', 'Client');
      expect(mockApollo.mutate).toHaveBeenCalled();
    });
  });

  // ── closeBonusMenu() ────────────────────────────────────────────────────────

  describe('closeBonusMenu()', () => {
    it('closes the menu when click target is outside data-bonus-menu', () => {
      svc.toggleBonusMenu('p-1');
      const outsideEl = document.createElement('div');
      svc.closeBonusMenu({ target: outsideEl } as unknown as Event);
      expect(svc.openMenuProjectId()).toBeNull();
    });

    it('keeps the menu open when click target is inside data-bonus-menu', () => {
      svc.toggleBonusMenu('p-1');
      const container = document.createElement('div');
      container.setAttribute('data-bonus-menu', '');
      const inner = document.createElement('span');
      container.appendChild(inner);
      document.body.appendChild(container);
      svc.closeBonusMenu({ target: inner } as unknown as Event);
      expect(svc.openMenuProjectId()).toBe('p-1');
      document.body.removeChild(container);
    });
  });

  // ── filteredProjects computed ───────────────────────────────────────────────

  describe('filteredProjects', () => {
    it('returns all projects when search is empty', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw(), makeRaw({ id: 'p-2', name: 'Other' })]),
      );
      await svc.load();
      expect(svc.filteredProjects()).toHaveLength(2);
    });

    it('filters by case-insensitive name match', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw({ name: 'Alpha Project' }), makeRaw({ id: 'p-2', name: 'Beta' })]),
      );
      await svc.load();
      svc.searchQuery.set('alpha');
      expect(svc.filteredProjects()).toHaveLength(1);
      expect(svc.filteredProjects()[0].name).toBe('Alpha Project');
    });
  });
});
