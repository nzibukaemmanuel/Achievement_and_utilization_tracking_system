import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { PiStore } from './pi.store';
import { PiService } from '@core/services/pi/pi.service';
import { DashboardService } from '@core/services/dashboard/dashboard.service';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ToastService } from '@core/services/toast/toast.service';
import { PAGE_SIZE } from '@helpers/pagination.utils';
import type { Pi, CreatePiInput } from '@core/types/pi.types';
import type { ScoringFramework } from '@core/types/configuration.types';

const makePi = (overrides: Partial<Pi> = {}): Pi => ({
  id: 'pi-1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'ONGOING',
  ...overrides,
});

const makeFramework = (overrides: Partial<ScoringFramework> = {}): ScoringFramework => ({
  id: 'fw-1',
  name: 'Standard',
  status: 'Active',
  createdAt: '2025-01-01',
  createdBy: 'Admin',
  weights: {},
  ...overrides,
});

const makeCreateInput = (overrides: Partial<CreatePiInput> = {}): CreatePiInput => ({
  code: 'PI-25.2',
  startDate: new Date('2025-04-01'),
  endDate: new Date('2025-06-30'),
  scoringFrameworkIds: ['fw-1'],
  ...overrides,
});

describe('PiStore', () => {
  let store: InstanceType<typeof PiStore>;
  let piPeriodsSignal: ReturnType<typeof signal<Pi[]>>;
  let tableRowsSignal: ReturnType<typeof signal<Pi[]>>;
  let tableMetaSignal: ReturnType<
    typeof signal<{ totalElements: number; totalPages: number; currentPage: number }>
  >;
  let tableLoadingSignal: ReturnType<typeof signal<boolean>>;
  let frameworksSignal: ReturnType<typeof signal<ScoringFramework[]>>;
  let mockPiService: {
    piPeriods: ReturnType<typeof signal<Pi[]>>;
    justEndedPi: ReturnType<typeof signal<Pi | null>>;
    tableRows: ReturnType<typeof signal<Pi[]>>;
    tableMeta: ReturnType<
      typeof signal<{ totalElements: number; totalPages: number; currentPage: number }>
    >;
    tableLoading: ReturnType<typeof signal<boolean>>;
    loadIfNeeded: ReturnType<typeof vi.fn>;
    loadJustEndedPi: ReturnType<typeof vi.fn>;
    loadTablePage: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    activate: ReturnType<typeof vi.fn>;
    deactivate: ReturnType<typeof vi.fn>;
    finalize: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    getById: ReturnType<typeof vi.fn>;
  };
  let mockFrameworksService: {
    frameworks: ReturnType<typeof signal<ScoringFramework[]>>;
  };
  let mockDashboardService: {
    setActivePi: ReturnType<typeof vi.fn>;
    refreshSummary: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    piPeriodsSignal = signal<Pi[]>([]);
    tableRowsSignal = signal<Pi[]>([]);
    tableMetaSignal = signal({ totalElements: 0, totalPages: 1, currentPage: 0 });
    tableLoadingSignal = signal(false);
    frameworksSignal = signal<ScoringFramework[]>([]);

    mockPiService = {
      piPeriods: piPeriodsSignal,
      justEndedPi: signal<Pi | null>(null),
      tableRows: tableRowsSignal,
      tableMeta: tableMetaSignal,
      tableLoading: tableLoadingSignal,
      loadIfNeeded: vi.fn(),
      loadJustEndedPi: vi.fn().mockResolvedValue(null),
      loadTablePage: vi.fn().mockResolvedValue(undefined),
      create: vi.fn().mockResolvedValue(undefined),
      activate: vi.fn().mockResolvedValue(undefined),
      deactivate: vi.fn().mockResolvedValue(undefined),
      finalize: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockResolvedValue(undefined),
      getById: vi.fn().mockResolvedValue(makePi()),
    };
    mockFrameworksService = {
      frameworks: frameworksSignal,
    };
    mockDashboardService = {
      setActivePi: vi.fn(),
      refreshSummary: vi.fn().mockResolvedValue(undefined),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        PiStore,
        { provide: PiService, useValue: mockPiService },
        { provide: DashboardService, useValue: mockDashboardService },
        { provide: ScoringFrameworksService, useValue: mockFrameworksService },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    store = TestBed.inject(PiStore);
  });

  beforeEach(() => localStorage.clear());

  afterEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('calls piService.loadIfNeeded on initialisation', () => {
    expect(mockPiService.loadIfNeeded).toHaveBeenCalledTimes(1);
  });

  it('calls piService.loadTablePage on initialisation with the default page and page size', () => {
    expect(mockPiService.loadTablePage).toHaveBeenCalledWith({
      page: 1,
      pageSize: PAGE_SIZE,
      name: undefined,
      status: undefined,
    });
  });

  it('initialises with empty searchQuery', () => {
    expect(store.searchQuery()).toBe('');
  });

  it('initialises with empty statusFilter', () => {
    expect(store.statusFilter()).toBe('');
  });

  it('initialises showCreateModal as false', () => {
    expect(store.showCreateModal()).toBe(false);
  });

  it('initialises openMenuId as null', () => {
    expect(store.openMenuId()).toBeNull();
  });

  it('initialises currentPage as 1', () => {
    expect(store.currentPage()).toBe(1);
  });

  it('initialises pageSize as PAGE_SIZE', () => {
    expect(store.pageSize()).toBe(PAGE_SIZE);
  });

  it('initialises pendingDeletePi as null', () => {
    expect(store.pendingDeletePi()).toBeNull();
  });

  it('loading reflects piService.tableLoading', () => {
    tableLoadingSignal.set(true);
    expect(store.loading()).toBe(true);
    tableLoadingSignal.set(false);
    expect(store.loading()).toBe(false);
  });

  describe('search', () => {
    it('sets searchQuery', async () => {
      await store.search('PI-25');
      expect(store.searchQuery()).toBe('PI-25');
    });

    it('resets currentPage to 1', async () => {
      await store.goToPage(3);
      await store.search('PI-25');
      expect(store.currentPage()).toBe(1);
    });

    it('calls piService.loadTablePage with the query and reset page', async () => {
      await store.search('PI-25');
      expect(mockPiService.loadTablePage).toHaveBeenLastCalledWith(
        expect.objectContaining({ name: 'PI-25', page: 1 }),
      );
    });

    it('passes current statusFilter to loadTablePage', async () => {
      await store.filterByStatus('ONGOING');
      await store.search('PI-25');
      expect(mockPiService.loadTablePage).toHaveBeenLastCalledWith(
        expect.objectContaining({ name: 'PI-25', status: 'ONGOING' }),
      );
    });
  });

  describe('filterByStatus', () => {
    it('sets statusFilter', async () => {
      await store.filterByStatus('ONGOING');
      expect(store.statusFilter()).toBe('ONGOING');
    });

    it('resets currentPage to 1', async () => {
      await store.goToPage(2);
      await store.filterByStatus('ONGOING');
      expect(store.currentPage()).toBe(1);
    });

    it('calls piService.loadTablePage with the status', async () => {
      await store.filterByStatus('ONGOING');
      expect(mockPiService.loadTablePage).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'ONGOING' }),
      );
    });

    it('passes undefined status when filter is cleared', async () => {
      await store.filterByStatus('');
      expect(mockPiService.loadTablePage).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: undefined }),
      );
    });
  });

  describe('setPageSize', () => {
    it('sets pageSize', async () => {
      await store.setPageSize(25);
      expect(store.pageSize()).toBe(25);
    });

    it('resets currentPage to 1', async () => {
      await store.goToPage(3);
      await store.setPageSize(50);
      expect(store.currentPage()).toBe(1);
    });

    it('calls piService.loadTablePage with the new page size', async () => {
      await store.setPageSize(100);
      expect(mockPiService.loadTablePage).toHaveBeenLastCalledWith(
        expect.objectContaining({ pageSize: 100, page: 1 }),
      );
    });
  });

  describe('goToPage', () => {
    it('sets currentPage', async () => {
      await store.goToPage(5);
      expect(store.currentPage()).toBe(5);
    });

    it('calls piService.loadTablePage with the requested page', async () => {
      await store.goToPage(5);
      expect(mockPiService.loadTablePage).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 5 }),
      );
    });
  });

  describe('nextPage', () => {
    it('increments currentPage when below totalPages', async () => {
      tableMetaSignal.set({ totalElements: 20, totalPages: 2, currentPage: 0 });
      await store.goToPage(1);
      await store.nextPage();
      expect(store.currentPage()).toBe(2);
    });

    it('does not exceed totalPages', async () => {
      tableMetaSignal.set({ totalElements: 1, totalPages: 1, currentPage: 0 });
      await store.goToPage(1);
      await store.nextPage();
      expect(store.currentPage()).toBe(1);
    });

    it('does not call loadTablePage again when already on the last page', async () => {
      tableMetaSignal.set({ totalElements: 1, totalPages: 1, currentPage: 0 });
      await store.goToPage(1);
      mockPiService.loadTablePage.mockClear();
      await store.nextPage();
      expect(mockPiService.loadTablePage).not.toHaveBeenCalled();
    });
  });

  describe('prevPage', () => {
    it('decrements currentPage when above 1', async () => {
      tableMetaSignal.set({ totalElements: 20, totalPages: 2, currentPage: 1 });
      await store.goToPage(2);
      await store.prevPage();
      expect(store.currentPage()).toBe(1);
    });

    it('does not go below 1', async () => {
      await store.goToPage(1);
      await store.prevPage();
      expect(store.currentPage()).toBe(1);
    });

    it('does not call loadTablePage again when already on page 1', async () => {
      await store.goToPage(1);
      mockPiService.loadTablePage.mockClear();
      await store.prevPage();
      expect(mockPiService.loadTablePage).not.toHaveBeenCalled();
    });
  });

  describe('openCreateModal / closeCreateModal', () => {
    it('openCreateModal sets showCreateModal to true', () => {
      store.openCreateModal();
      expect(store.showCreateModal()).toBe(true);
    });

    it('closeCreateModal sets showCreateModal to false', () => {
      store.openCreateModal();
      store.closeCreateModal();
      expect(store.showCreateModal()).toBe(false);
    });
  });

  describe('toggleMenu', () => {
    it('opens menu for the given id', () => {
      store.toggleMenu('pi-1');
      expect(store.openMenuId()).toBe('pi-1');
    });

    it('closes menu when toggled again', () => {
      store.toggleMenu('pi-1');
      store.toggleMenu('pi-1');
      expect(store.openMenuId()).toBeNull();
    });

    it('switches to a different id', () => {
      store.toggleMenu('pi-1');
      store.toggleMenu('pi-2');
      expect(store.openMenuId()).toBe('pi-2');
    });
  });

  describe('closeMenu', () => {
    it('sets openMenuId to null', () => {
      store.toggleMenu('pi-1');
      store.closeMenu();
      expect(store.openMenuId()).toBeNull();
    });
  });

  describe('frameworks of a PI', () => {
    it('passes every chosen framework to the service when creating', async () => {
      mockPiService.create.mockResolvedValue('pi-new');
      const input = makeCreateInput({ scoringFrameworkIds: ['fw-1', 'fw-2', 'fw-3'] });

      await store.createPi(input);

      expect(mockPiService.create).toHaveBeenCalledWith(input);
    });

    it('passes every chosen framework to the service when updating', async () => {
      const input = makeCreateInput({ scoringFrameworkIds: ['fw-2', 'fw-1'] });

      await store.updatePi('pi-new', input);

      expect(mockPiService.update).toHaveBeenCalledWith('pi-new', input);
    });
  });
  describe('createPi', () => {
    it('leaves modal open/close state to the caller', async () => {
      store.openCreateModal();
      const input = makeCreateInput();
      await store.createPi(input);
      expect(store.showCreateModal()).toBe(true);
    });

    it('calls piService.create with the input', async () => {
      const input = makeCreateInput();
      await store.createPi(input);
      expect(mockPiService.create).toHaveBeenCalledWith(input);
    });

    it('shows success toast on success', async () => {
      await store.createPi(makeCreateInput());
      expect(mockToast.success).toHaveBeenCalledWith('PI created successfully');
    });

    it('refreshes the table page on success', async () => {
      mockPiService.loadTablePage.mockClear();
      await store.createPi(makeCreateInput());
      expect(mockPiService.loadTablePage).toHaveBeenCalledTimes(1);
    });

    it('propagates the error to the global error handler when piService.create throws', async () => {
      mockPiService.create.mockRejectedValue(new Error('GraphQL error'));
      await expect(store.createPi(makeCreateInput())).rejects.toThrow('GraphQL error');
    });

    it('does not show success toast when create throws', async () => {
      mockPiService.create.mockRejectedValue(new Error('GraphQL error'));
      await store.createPi(makeCreateInput()).catch(() => undefined);
      expect(mockToast.success).not.toHaveBeenCalled();
    });
  });

  describe('updatePi', () => {
    it('calls piService.update with the id and input', async () => {
      const input = makeCreateInput();
      await store.updatePi('pi-1', input);
      expect(mockPiService.update).toHaveBeenCalledWith('pi-1', input);
    });

    it('shows success toast on success', async () => {
      await store.updatePi('pi-1', makeCreateInput());
      expect(mockToast.success).toHaveBeenCalledWith('PI updated successfully');
    });

    it('propagates the error when piService.update throws', async () => {
      mockPiService.update.mockRejectedValue(new Error('GraphQL error'));
      await expect(store.updatePi('pi-1', makeCreateInput())).rejects.toThrow('GraphQL error');
    });

    it('does not show success toast when update throws', async () => {
      mockPiService.update.mockRejectedValue(new Error('GraphQL error'));
      await store.updatePi('pi-1', makeCreateInput()).catch(() => undefined);
      expect(mockToast.success).not.toHaveBeenCalled();
    });
  });

  describe('getById', () => {
    it('delegates to piService.getById', async () => {
      const pi = makePi({ id: 'pi-1' });
      mockPiService.getById.mockResolvedValue(pi);
      const result = await store.getById('pi-1');
      expect(mockPiService.getById).toHaveBeenCalledWith('pi-1');
      expect(result).toEqual(pi);
    });
  });

  describe('activate', () => {
    it('calls piService.activate with pi.id', async () => {
      const pi = makePi({ id: 'pi-1', code: 'PI-25.1' });
      await store.activate(pi);
      expect(mockPiService.activate).toHaveBeenCalledWith('pi-1');
    });

    it('shows success toast with pi.code', async () => {
      const pi = makePi({ id: 'pi-1', code: 'PI-25.1' });
      await store.activate(pi);
      expect(mockToast.success).toHaveBeenCalledWith('PI-25.1 activated successfully.');
    });

    it('propagates the error to the global error handler when piService.activate throws', async () => {
      mockPiService.activate.mockRejectedValue(new Error('Network error'));
      await expect(store.activate(makePi())).rejects.toThrow('Network error');
    });

    it('does not show success toast when activate throws', async () => {
      mockPiService.activate.mockRejectedValue(new Error('Network error'));
      await store.activate(makePi()).catch(() => undefined);
      expect(mockToast.success).not.toHaveBeenCalled();
    });

    it('sets active pi to pi.id/pi.code immediately on success', async () => {
      const pi = makePi({ id: 'pi-1', code: 'PI-25.1' });
      await store.activate(pi);
      expect(mockDashboardService.setActivePi).toHaveBeenCalledWith({
        id: 'pi-1',
        code: 'PI-25.1',
      });
    });

    it('refreshes dashboard summary on success', async () => {
      await store.activate(makePi());
      expect(mockDashboardService.refreshSummary).toHaveBeenCalledTimes(1);
    });

    it('does not update dashboard when activate throws', async () => {
      mockPiService.activate.mockRejectedValue(new Error('Network error'));
      await store.activate(makePi()).catch(() => undefined);
      expect(mockDashboardService.setActivePi).not.toHaveBeenCalled();
      expect(mockDashboardService.refreshSummary).not.toHaveBeenCalled();
    });
  });

  describe('deactivate', () => {
    it('calls piService.deactivate with pi.id', async () => {
      const pi = makePi({ id: 'pi-2', code: 'PI-25.2' });
      await store.deactivate(pi);
      expect(mockPiService.deactivate).toHaveBeenCalledWith('pi-2');
    });

    it('shows success toast with pi.code', async () => {
      const pi = makePi({ id: 'pi-2', code: 'PI-25.2' });
      await store.deactivate(pi);
      expect(mockToast.success).toHaveBeenCalledWith('PI-25.2 deactivated successfully.');
    });

    it('propagates the error to the global error handler when piService.deactivate throws', async () => {
      mockPiService.deactivate.mockRejectedValue(new Error('Network error'));
      await expect(store.deactivate(makePi())).rejects.toThrow('Network error');
    });

    it('does not show success toast when deactivate throws', async () => {
      mockPiService.deactivate.mockRejectedValue(new Error('Network error'));
      await store.deactivate(makePi()).catch(() => undefined);
      expect(mockToast.success).not.toHaveBeenCalled();
    });

    it('clears active pi immediately on success', async () => {
      await store.deactivate(makePi());
      expect(mockDashboardService.setActivePi).toHaveBeenCalledWith(null);
    });

    it('refreshes dashboard summary on success', async () => {
      await store.deactivate(makePi());
      expect(mockDashboardService.refreshSummary).toHaveBeenCalledTimes(1);
    });

    it('does not update dashboard when deactivate throws', async () => {
      mockPiService.deactivate.mockRejectedValue(new Error('Network error'));
      await store.deactivate(makePi()).catch(() => undefined);
      expect(mockDashboardService.setActivePi).not.toHaveBeenCalled();
      expect(mockDashboardService.refreshSummary).not.toHaveBeenCalled();
    });
  });

  describe('openFinalizeConfirm / cancelFinalizeConfirm', () => {
    it('openFinalizeConfirm sets pendingFinalizePi', () => {
      const pi = makePi();
      store.openFinalizeConfirm(pi);
      expect(store.pendingFinalizePi()?.id).toBe('pi-1');
    });

    it('cancelFinalizeConfirm clears pendingFinalizePi', () => {
      store.openFinalizeConfirm(makePi());
      store.cancelFinalizeConfirm();
      expect(store.pendingFinalizePi()).toBeNull();
    });
  });

  describe('confirmFinalize', () => {
    it('clears pendingFinalizePi immediately', async () => {
      store.openFinalizeConfirm(makePi());
      await store.confirmFinalize();
      expect(store.pendingFinalizePi()).toBeNull();
    });

    it('does nothing if pendingFinalizePi was already null', async () => {
      await store.confirmFinalize();
      expect(mockPiService.finalize).not.toHaveBeenCalled();
    });

    it('calls piService.finalize with the pi id', async () => {
      const pi = makePi({ id: 'pi-3', code: 'PI-25.3' });
      store.openFinalizeConfirm(pi);
      await store.confirmFinalize();
      expect(mockPiService.finalize).toHaveBeenCalledWith('pi-3');
    });

    it('shows success toast with pi.code', async () => {
      store.openFinalizeConfirm(makePi({ id: 'pi-3', code: 'PI-25.3' }));
      await store.confirmFinalize();
      expect(mockToast.success).toHaveBeenCalledWith('PI-25.3 finalized successfully.');
    });

    it('refreshes the table page on success', async () => {
      store.openFinalizeConfirm(makePi({ id: 'pi-3', code: 'PI-25.3' }));
      mockPiService.loadTablePage.mockClear();
      await store.confirmFinalize();
      expect(mockPiService.loadTablePage).toHaveBeenCalledTimes(1);
    });

    it('propagates the error to the global error handler when piService.finalize throws', async () => {
      mockPiService.finalize.mockRejectedValue(new Error('Network error'));
      store.openFinalizeConfirm(makePi());
      await expect(store.confirmFinalize()).rejects.toThrow('Network error');
    });

    it('does not show success toast when finalize throws', async () => {
      mockPiService.finalize.mockRejectedValue(new Error('Network error'));
      store.openFinalizeConfirm(makePi());
      await store.confirmFinalize().catch(() => undefined);
      expect(mockToast.success).not.toHaveBeenCalled();
    });
  });

  describe('openDeleteConfirm / cancelDelete', () => {
    it('openDeleteConfirm sets pendingDeletePi', () => {
      const pi = makePi();
      store.openDeleteConfirm(pi);
      expect(store.pendingDeletePi()?.id).toBe('pi-1');
    });

    it('cancelDelete clears pendingDeletePi', () => {
      store.openDeleteConfirm(makePi());
      store.cancelDelete();
      expect(store.pendingDeletePi()).toBeNull();
    });
  });

  describe('confirmDelete', () => {
    it('clears pendingDeletePi immediately', async () => {
      store.openDeleteConfirm(makePi());
      await store.confirmDelete();
      expect(store.pendingDeletePi()).toBeNull();
    });

    it('does nothing if pendingDeletePi was already null', async () => {
      await store.confirmDelete();
      expect(mockPiService.delete).not.toHaveBeenCalled();
    });

    it('calls piService.delete with the pi id', async () => {
      const pi = makePi({ id: 'pi-1', code: 'PI-25.1' });
      store.openDeleteConfirm(pi);
      await store.confirmDelete();
      expect(mockPiService.delete).toHaveBeenCalledWith('pi-1');
    });

    it('shows success toast with pi.code', async () => {
      store.openDeleteConfirm(makePi({ id: 'pi-1', code: 'PI-25.1' }));
      await store.confirmDelete();
      expect(mockToast.success).toHaveBeenCalledWith('PI-25.1 deleted successfully.');
    });

    it('refreshes the table page on success', async () => {
      store.openDeleteConfirm(makePi({ id: 'pi-1', code: 'PI-25.1' }));
      mockPiService.loadTablePage.mockClear();
      await store.confirmDelete();
      expect(mockPiService.loadTablePage).toHaveBeenCalledTimes(1);
    });

    it('propagates the error to the global error handler when piService.delete throws', async () => {
      mockPiService.delete.mockRejectedValue(new Error('Network error'));
      store.openDeleteConfirm(makePi());
      await expect(store.confirmDelete()).rejects.toThrow('Network error');
    });

    it('does not show success toast when delete throws', async () => {
      mockPiService.delete.mockRejectedValue(new Error('Network error'));
      store.openDeleteConfirm(makePi());
      await store.confirmDelete().catch(() => undefined);
      expect(mockToast.success).not.toHaveBeenCalled();
    });
  });

  describe('frameworkOptions', () => {
    it('maps frameworks to value/label pairs', () => {
      frameworksSignal.set([
        makeFramework({ id: 'fw-1', name: 'Standard' }),
        makeFramework({ id: 'fw-2', name: 'Advanced' }),
      ]);
      const options = store.frameworkOptions();
      expect(options).toEqual([
        { value: 'fw-1', label: 'Standard' },
        { value: 'fw-2', label: 'Advanced' },
      ]);
    });

    it('returns empty array when no frameworks exist', () => {
      expect(store.frameworkOptions()).toEqual([]);
    });

    it('only offers active frameworks for assignment', () => {
      frameworksSignal.set([
        makeFramework({ id: 'fw-1', name: 'Standard', status: 'Active' }),
        makeFramework({ id: 'fw-2', name: 'Legacy', status: 'Deactivated' }),
        makeFramework({ id: 'fw-3', name: 'Advanced', status: 'Active' }),
      ]);
      expect(store.frameworkOptions()).toEqual([
        { value: 'fw-1', label: 'Standard' },
        { value: 'fw-3', label: 'Advanced' },
      ]);
    });

    it('allFrameworkOptions includes deactivated frameworks too', () => {
      frameworksSignal.set([
        makeFramework({ id: 'fw-1', name: 'Standard', status: 'Active' }),
        makeFramework({ id: 'fw-2', name: 'Legacy', status: 'Deactivated' }),
      ]);
      expect(store.allFrameworkOptions()).toEqual([
        { value: 'fw-1', label: 'Standard' },
        { value: 'fw-2', label: 'Legacy' },
      ]);
    });
  });

  describe('piPeriods', () => {
    it('proxies the full, unpaginated piService cache for duplicate-code validation', () => {
      piPeriodsSignal.set([makePi({ id: 'pi-1' }), makePi({ id: 'pi-2', code: 'PI-25.2' })]);
      expect(store.piPeriods().length).toBe(2);
    });
  });

  describe('tableRows', () => {
    it('proxies the server-paginated rows from piService', () => {
      tableRowsSignal.set([makePi({ id: 'pi-1' })]);
      expect(store.tableRows().length).toBe(1);
    });
  });

  describe('totalElements', () => {
    it('reflects piService.tableMeta().totalElements', () => {
      tableMetaSignal.set({ totalElements: 42, totalPages: 5, currentPage: 0 });
      expect(store.totalElements()).toBe(42);
    });

    it('is 0 by default', () => {
      expect(store.totalElements()).toBe(0);
    });
  });

  describe('totalPages', () => {
    it('reflects piService.tableMeta().totalPages', () => {
      tableMetaSignal.set({ totalElements: 42, totalPages: 5, currentPage: 0 });
      expect(store.totalPages()).toBe(5);
    });

    it('is at least 1 when tableMeta reports 0', () => {
      tableMetaSignal.set({ totalElements: 0, totalPages: 0, currentPage: 0 });
      expect(store.totalPages()).toBe(1);
    });
  });

  describe('pageRangeEnd', () => {
    it('is 0 when there are no elements', () => {
      expect(store.pageRangeEnd()).toBe(0);
    });

    it('returns pageSize on page 1 when there are more elements than pageSize', async () => {
      tableMetaSignal.set({ totalElements: 11, totalPages: 2, currentPage: 0 });
      await store.goToPage(1);
      expect(store.pageRangeEnd()).toBe(PAGE_SIZE);
    });

    it('returns total count on the last page', async () => {
      tableMetaSignal.set({ totalElements: 11, totalPages: 2, currentPage: 1 });
      await store.goToPage(2);
      expect(store.pageRangeEnd()).toBe(11);
    });
  });

  describe('pageNumbers', () => {
    it('returns [1] when only one page exists', () => {
      expect(store.pageNumbers()).toEqual([1]);
    });

    it('returns all page numbers when total is 7 or fewer pages', () => {
      tableMetaSignal.set({ totalElements: 65, totalPages: 7, currentPage: 0 });
      expect(store.pageNumbers()).toContain(1);
      expect(store.pageNumbers()).toContain(3);
    });
  });
});
