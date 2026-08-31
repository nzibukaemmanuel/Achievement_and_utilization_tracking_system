import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { ProjectsService } from './projects.service';
import { ToastService } from '@core/services/toast/toast.service';

const makeRaw = (overrides: Record<string, unknown> = {}) => ({
  id: 'p-1',
  name: 'Test Project',
  clientName: 'ACME',
  type: 'EXTERNAL',
  bonusEligibility: 'CLIENT',
  status: 'ACTIVE',
  ...overrides,
});

const makeQueryResult = (content: unknown[] = []) =>
  of({ data: { projects: { content, meta: { totalElements: content.length, totalPages: 1 } } } });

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

  it('starts with no open bonus menu', () => {
    expect(svc.openMenuProjectId()).toBeNull();
  });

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

    it('sets loading to false after failure', async () => {
      mockApollo.query.mockImplementation(() => {
        throw new Error('err');
      });
      await expect(svc.load()).rejects.toThrow('err');
      expect(svc.loading()).toBe(false);
    });

    it('does nothing when data is null', async () => {
      mockApollo.query.mockReturnValue(of({ data: null }));
      await svc.load();
      expect(svc.projects()).toHaveLength(0);
    });

    it('passes type as uppercase in the query variables', async () => {
      await svc.load('external');
      const calledVars = mockApollo.query.mock.calls[0][0].variables;
      expect(calledVars.input.type).toBe('EXTERNAL');
    });

    it('omits type from variables when not provided', async () => {
      await svc.load();
      const calledVars = mockApollo.query.mock.calls[0][0].variables;
      expect(calledVars.input.type).toBeUndefined();
    });
  });

  describe('mapProject()', () => {
    it('maps EXTERNAL type to External', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ type: 'EXTERNAL' })]));
      await svc.load();
      expect(svc.projects()[0].type).toBe('External');
    });

    it('maps non-EXTERNAL type to Internal', async () => {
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

    it('falls back to - for unknown bonusEligibility', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ bonusEligibility: 'UNKNOWN' })]));
      await svc.load();
      expect(svc.projects()[0].bonusEligibility).toBe('-');
    });

    it('maps null clientName to undefined', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ clientName: null })]));
      await svc.load();
      expect(svc.projects()[0].clientName).toBeUndefined();
    });

    it('passes through startDate and endDate', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw({ startDate: '2025-12-01', endDate: '2025-12-31' })]),
      );
      await svc.load();
      expect(svc.projects()[0].startDate).toBe('2025-12-01');
      expect(svc.projects()[0].endDate).toBe('2025-12-31');
    });

    it('maps null startDate and endDate to undefined', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw({ startDate: null, endDate: null })]),
      );
      await svc.load();
      expect(svc.projects()[0].startDate).toBeUndefined();
      expect(svc.projects()[0].endDate).toBeUndefined();
    });
  });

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
  });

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

    it('does not update if mutation returns null data', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw()]));
      await svc.load();
      mockApollo.mutate.mockReturnValue(of({ data: { updateProjectBonusEligibility: null } }));
      await svc.updateBonusEligibility('p-1', 'Client');
      expect(svc.projects()[0].bonusEligibility).toBe('Client');
    });
  });

  describe('syncResources()', () => {
    it('calls load after a successful sync', async () => {
      await svc.syncResources();
      expect(mockApollo.query).toHaveBeenCalled();
    });

    it('shows success toast after syncing', async () => {
      await svc.syncResources();
      expect(mockToast.success).toHaveBeenCalledWith('Resources synced successfully.');
    });

    it('sets loading to false after sync', async () => {
      await svc.syncResources();
      expect(svc.loading()).toBe(false);
    });
  });

  describe('onSearch()', () => {
    it('updates searchQuery', () => {
      svc.onSearch('apollo');
      expect(svc.searchQuery()).toBe('apollo');
    });

    it('filters the currently loaded table page by name', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw({ name: 'Alpha' }), makeRaw({ id: 'p-2', name: 'Beta' })]),
      );
      await svc.loadTablePage();
      svc.onSearch('alpha');
      expect(svc.filteredProjects().every((p) => p.name.toLowerCase().includes('alpha'))).toBe(
        true,
      );
    });
  });

  describe('onTypeFilter()', () => {
    it('updates typeFilter and resets currentPage', () => {
      svc.onTypeFilter('External');
      expect(svc.typeFilter()).toBe('External');
      expect(svc.currentPage()).toBe(1);
    });

    it('reloads the table with the filter value', async () => {
      await svc.onTypeFilter('External');
      const lastCall = mockApollo.query.mock.calls[mockApollo.query.mock.calls.length - 1][0];
      expect(lastCall.variables.input.type).toBe('EXTERNAL');
    });
  });

  describe('onDateFromFilter() / onDateToFilter()', () => {
    it('updates dateFromFilter and dateToFilter', () => {
      const from = new Date(2025, 11, 1);
      const to = new Date(2025, 11, 31);
      svc.onDateFromFilter(from);
      svc.onDateToFilter(to);
      expect(svc.dateFromFilter()).toBe(from);
      expect(svc.dateToFilter()).toBe(to);
    });

    it('keeps only projects whose date range falls within the filter', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([
          makeRaw({ id: 'p-1', startDate: '2025-12-01', endDate: '2025-12-31' }),
          makeRaw({ id: 'p-2', startDate: '2025-01-01', endDate: '2025-01-31' }),
        ]),
      );
      await svc.loadTablePage();
      svc.onDateFromFilter(new Date(2025, 11, 1));
      svc.onDateToFilter(new Date(2025, 11, 31));
      const ids = svc.filteredProjects().map((p) => p.id);
      expect(ids).toEqual(['p-1']);
    });

    it('excludes projects with no start/end date once a filter is set', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw({ startDate: null, endDate: null })]),
      );
      await svc.loadTablePage();
      svc.onDateFromFilter(new Date(2025, 11, 1));
      expect(svc.filteredProjects()).toHaveLength(0);
    });
  });

  describe('loadTablePage()', () => {
    it('populates tableRows and tableMeta from the query result', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw()]));
      await svc.loadTablePage();
      expect(svc.tableRows()).toHaveLength(1);
      expect(svc.tableMeta().totalElements).toBe(1);
    });
  });

  describe('goToPage / nextPage / prevPage', () => {
    it('goToPage sets currentPage and reloads', async () => {
      await svc.goToPage(2);
      expect(svc.currentPage()).toBe(2);
    });

    it('prevPage does not go below page 1', () => {
      svc.prevPage();
      expect(svc.currentPage()).toBe(1);
    });
  });

  describe('loadProjectDetail()', () => {
    const makeDetailResult = (overrides: Record<string, unknown> = {}) =>
      of({
        data: {
          project: {
            ...makeRaw(),
            piPeriods: [{ id: 'pi-1', code: 'PI-2024-Q1', status: 'ONGOING' }],
            ...overrides,
          },
        },
      });

    it('adds the project into the projects list', async () => {
      mockApollo.query.mockReturnValueOnce(makeDetailResult());
      await svc.loadProjectDetail('p-1');
      expect(svc.projects()).toHaveLength(1);
      expect(svc.projects()[0].id).toBe('p-1');
    });

    it('updates an existing project in place rather than duplicating it', async () => {
      mockApollo.query.mockReturnValueOnce(makeQueryResult([makeRaw({ name: 'Old Name' })]));
      await svc.load();
      mockApollo.query.mockReturnValueOnce(makeDetailResult({ name: 'New Name' }));
      await svc.loadProjectDetail('p-1');
      expect(svc.projects()).toHaveLength(1);
      expect(svc.projects()[0].name).toBe('New Name');
    });

    it('sets piHistory from the piPeriods on the response', async () => {
      mockApollo.query.mockReturnValueOnce(makeDetailResult());
      await svc.loadProjectDetail('p-1');
      expect(svc.piHistory()).toEqual([{ id: 'pi-1', code: 'PI-2024-Q1', status: 'ONGOING' }]);
    });

    it('does nothing when the project is not found', async () => {
      mockApollo.query.mockReturnValueOnce(of({ data: { project: null } }));
      await svc.loadProjectDetail('missing');
      expect(svc.projects()).toHaveLength(0);
      expect(svc.piHistory()).toEqual([]);
    });

    it('sets loading and piHistoryLoading to false after completing', async () => {
      mockApollo.query.mockReturnValueOnce(makeDetailResult());
      await svc.loadProjectDetail('p-1');
      expect(svc.loading()).toBe(false);
      expect(svc.piHistoryLoading()).toBe(false);
    });

    it('sets loading and piHistoryLoading to false when the query fails', async () => {
      mockApollo.query.mockImplementation(() => {
        throw new Error('err');
      });
      await expect(svc.loadProjectDetail('p-1')).rejects.toThrow('err');
      expect(svc.loading()).toBe(false);
      expect(svc.piHistoryLoading()).toBe(false);
    });
  });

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

  describe('filteredProjects', () => {
    it('returns all projects when search is empty', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw(), makeRaw({ id: 'p-2', name: 'Other' })]),
      );
      await svc.loadTablePage();
      expect(svc.filteredProjects()).toHaveLength(2);
    });

    it('filters by case-insensitive name match', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw({ name: 'Alpha Project' }), makeRaw({ id: 'p-2', name: 'Beta' })]),
      );
      svc.searchQuery.set('alpha');
      await svc.loadSearchResults();
      expect(svc.filteredProjects()).toHaveLength(1);
      expect(svc.filteredProjects()[0].name).toBe('Alpha Project');
    });
  });
});
