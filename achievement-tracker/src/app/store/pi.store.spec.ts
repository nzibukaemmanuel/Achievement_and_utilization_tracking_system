import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { PiStore } from './pi.store';
import { PiService } from '@core/services/pi/pi.service';
import { DashboardService } from '@core/services/dashboard/dashboard.service';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ToastService } from '@core/services/toast/toast.service';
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

const makeCreateInput = (): CreatePiInput => ({
  startDate: new Date('2025-04-01'),
  endDate: new Date('2025-06-30'),
  scoringFrameworkId: 'fw-1',
});

describe('PiStore', () => {
  let store: InstanceType<typeof PiStore>;
  let piPeriodsSignal: ReturnType<typeof signal<Pi[]>>;
  let loadingSignal: ReturnType<typeof signal<boolean>>;
  let frameworksSignal: ReturnType<typeof signal<ScoringFramework[]>>;
  let mockPiService: {
    piPeriods: ReturnType<typeof signal<Pi[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    justEndedPi: ReturnType<typeof signal<Pi | null>>;
    load: ReturnType<typeof vi.fn>;
    loadIfNeeded: ReturnType<typeof vi.fn>;
    loadJustEndedPi: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    activate: ReturnType<typeof vi.fn>;
    deactivate: ReturnType<typeof vi.fn>;
    finalize: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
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
    loadingSignal = signal(false);
    frameworksSignal = signal<ScoringFramework[]>([]);

    mockPiService = {
      piPeriods: piPeriodsSignal,
      loading: loadingSignal,
      justEndedPi: signal<Pi | null>(null),
      load: vi.fn().mockResolvedValue(undefined),
      loadIfNeeded: vi.fn(),
      loadJustEndedPi: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue(undefined),
      activate: vi.fn().mockResolvedValue(undefined),
      deactivate: vi.fn().mockResolvedValue(undefined),
      finalize: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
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

  afterEach(() => vi.clearAllMocks());

  // ── onInit hook ───────────────────────────────────────────────────────────

  it('calls piService.loadIfNeeded on initialisation', () => {
    expect(mockPiService.loadIfNeeded).toHaveBeenCalledTimes(1);
  });

  // ── Initial state ─────────────────────────────────────────────────────────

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

  it('initialises pendingDeletePi as null', () => {
    expect(store.pendingDeletePi()).toBeNull();
  });

  // ── loading computed ──────────────────────────────────────────────────────

  it('loading reflects piService.loading', () => {
    loadingSignal.set(true);
    expect(store.loading()).toBe(true);
    loadingSignal.set(false);
    expect(store.loading()).toBe(false);
  });

  // ── setSearchQuery ────────────────────────────────────────────────────────

  describe('setSearchQuery', () => {
    it('sets searchQuery without triggering a load', () => {
      const callsBefore = mockPiService.load.mock.calls.length;
      store.setSearchQuery('PI-25');
      expect(store.searchQuery()).toBe('PI-25');
      expect(mockPiService.load.mock.calls.length).toBe(callsBefore);
    });

    it('resets currentPage to 1', () => {
      store.goToPage(3);
      store.setSearchQuery('PI-25');
      expect(store.currentPage()).toBe(1);
    });
  });

  // ── search ────────────────────────────────────────────────────────────────

  describe('search', () => {
    it('sets searchQuery', async () => {
      await store.search('PI-25');
      expect(store.searchQuery()).toBe('PI-25');
    });

    it('resets currentPage to 1', async () => {
      store.goToPage(3);
      await store.search('PI-25');
      expect(store.currentPage()).toBe(1);
    });

    it('calls piService.load with the query', async () => {
      await store.search('PI-25');
      expect(mockPiService.load).toHaveBeenCalledWith(expect.objectContaining({ name: 'PI-25' }));
    });

    it('passes current statusFilter to load', async () => {
      await store.filterByStatus('ONGOING');
      await store.search('PI-25');
      expect(mockPiService.load).toHaveBeenLastCalledWith(
        expect.objectContaining({ name: 'PI-25', status: 'ONGOING' }),
      );
    });
  });

  // ── filterByStatus ────────────────────────────────────────────────────────

  describe('filterByStatus', () => {
    it('sets statusFilter', async () => {
      await store.filterByStatus('ONGOING');
      expect(store.statusFilter()).toBe('ONGOING');
    });

    it('resets currentPage to 1', async () => {
      store.goToPage(2);
      await store.filterByStatus('ONGOING');
      expect(store.currentPage()).toBe(1);
    });

    it('calls piService.load with the status', async () => {
      await store.filterByStatus('ONGOING');
      expect(mockPiService.load).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'ONGOING' }),
      );
    });

    it('passes undefined status when filter is cleared', async () => {
      await store.filterByStatus('');
      expect(mockPiService.load).toHaveBeenCalledWith(
        expect.objectContaining({ status: undefined }),
      );
    });
  });

  // ── pagination ────────────────────────────────────────────────────────────

  describe('goToPage', () => {
    it('sets currentPage', () => {
      store.goToPage(5);
      expect(store.currentPage()).toBe(5);
    });
  });

  describe('nextPage', () => {
    it('increments currentPage when below totalPages', async () => {
      piPeriodsSignal.set(
        Array.from({ length: 11 }, (_, i) => makePi({ id: `pi-${i}`, code: `PI-${i}` })),
      );
      store.goToPage(1);
      await store.nextPage();
      expect(store.currentPage()).toBe(2);
    });

    it('does not exceed totalPages', async () => {
      piPeriodsSignal.set([makePi()]);
      store.goToPage(1);
      await store.nextPage();
      expect(store.currentPage()).toBe(1);
    });
  });

  describe('prevPage', () => {
    it('decrements currentPage when above 1', () => {
      piPeriodsSignal.set(
        Array.from({ length: 11 }, (_, i) => makePi({ id: `pi-${i}`, code: `PI-${i}` })),
      );
      store.goToPage(2);
      store.prevPage();
      expect(store.currentPage()).toBe(1);
    });

    it('does not go below 1', () => {
      store.goToPage(1);
      store.prevPage();
      expect(store.currentPage()).toBe(1);
    });
  });

  // ── create modal ──────────────────────────────────────────────────────────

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

  // ── menu ──────────────────────────────────────────────────────────────────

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

  // ── createPi ──────────────────────────────────────────────────────────────

  describe('createPi', () => {
    it('closes modal before the network call', async () => {
      store.openCreateModal();
      const input = makeCreateInput();
      await store.createPi(input);
      expect(store.showCreateModal()).toBe(false);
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

  // ── activate ──────────────────────────────────────────────────────────────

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

  // ── deactivate ────────────────────────────────────────────────────────────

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

  // ── finalize ──────────────────────────────────────────────────────────────

  describe('finalize', () => {
    it('calls piService.finalize with pi.id', async () => {
      const pi = makePi({ id: 'pi-3', code: 'PI-25.3' });
      await store.finalize(pi);
      expect(mockPiService.finalize).toHaveBeenCalledWith('pi-3');
    });

    it('shows success toast with pi.code', async () => {
      const pi = makePi({ id: 'pi-3', code: 'PI-25.3' });
      await store.finalize(pi);
      expect(mockToast.success).toHaveBeenCalledWith('PI-25.3 finalized successfully.');
    });

    it('propagates the error to the global error handler when piService.finalize throws', async () => {
      mockPiService.finalize.mockRejectedValue(new Error('Network error'));
      await expect(store.finalize(makePi())).rejects.toThrow('Network error');
    });

    it('does not show success toast when finalize throws', async () => {
      mockPiService.finalize.mockRejectedValue(new Error('Network error'));
      await store.finalize(makePi()).catch(() => undefined);
      expect(mockToast.success).not.toHaveBeenCalled();
    });
  });

  // ── openDeleteConfirm / cancelDelete ─────────────────────────────────────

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

  // ── confirmDelete ─────────────────────────────────────────────────────────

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

  // ── computed: frameworkOptions ────────────────────────────────────────────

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
  });

  // ── computed: filteredPis ─────────────────────────────────────────────────

  describe('filteredPis', () => {
    beforeEach(() => {
      piPeriodsSignal.set([
        makePi({ id: 'pi-1', code: 'PI-25.1', status: 'ONGOING' }),
        makePi({ id: 'pi-2', code: 'PI-25.2', status: 'UPCOMING' }),
        makePi({ id: 'pi-3', code: 'PI-24.4', status: 'ONGOING' }),
      ]);
    });

    it('returns all PIs with no filters', () => {
      expect(store.filteredPis().length).toBe(3);
    });

    it('filters by searchQuery (case-insensitive)', async () => {
      await store.search('pi-25');
      expect(store.filteredPis().length).toBe(2);
    });

    it('filters by statusFilter', async () => {
      await store.filterByStatus('UPCOMING');
      expect(store.filteredPis().length).toBe(1);
      expect(store.filteredPis()[0].code).toBe('PI-25.2');
    });

    it('combines search and status filters', async () => {
      await store.search('PI-25');
      await store.filterByStatus('ONGOING');
      expect(store.filteredPis().length).toBe(1);
      expect(store.filteredPis()[0].code).toBe('PI-25.1');
    });

    it('returns empty array when no PIs match', async () => {
      await store.search('NONEXISTENT');
      expect(store.filteredPis().length).toBe(0);
    });
  });

  // ── computed: totalElements ───────────────────────────────────────────────

  describe('totalElements', () => {
    it('reflects the count of filtered PIs', () => {
      piPeriodsSignal.set([makePi(), makePi({ id: 'pi-2', code: 'PI-25.2' })]);
      expect(store.totalElements()).toBe(2);
    });

    it('is 0 when no PIs exist', () => {
      expect(store.totalElements()).toBe(0);
    });
  });

  // ── computed: totalPages / paginatedPis ──────────────────────────────────

  describe('paginatedPis', () => {
    it('totalPages is 1 when list is empty', () => {
      expect(store.totalPages()).toBe(1);
    });

    it('returns first 10 items on page 1', () => {
      piPeriodsSignal.set(
        Array.from({ length: 11 }, (_, i) => makePi({ id: `pi-${i}`, code: `PI-${i}` })),
      );
      expect(store.paginatedPis().length).toBe(10);
    });

    it('returns remaining items on page 2', () => {
      piPeriodsSignal.set(
        Array.from({ length: 11 }, (_, i) => makePi({ id: `pi-${i}`, code: `PI-${i}` })),
      );
      store.goToPage(2);
      expect(store.paginatedPis().length).toBe(1);
    });
  });

  // ── computed: pageRangeEnd ────────────────────────────────────────────────

  describe('pageRangeEnd', () => {
    it('is 0 when list is empty', () => {
      expect(store.pageRangeEnd()).toBe(0);
    });

    it('returns 10 on page 1 with 11 items', () => {
      piPeriodsSignal.set(
        Array.from({ length: 11 }, (_, i) => makePi({ id: `pi-${i}`, code: `PI-${i}` })),
      );
      expect(store.pageRangeEnd()).toBe(10);
    });

    it('returns total count on last page', () => {
      piPeriodsSignal.set(
        Array.from({ length: 11 }, (_, i) => makePi({ id: `pi-${i}`, code: `PI-${i}` })),
      );
      store.goToPage(2);
      expect(store.pageRangeEnd()).toBe(11);
    });
  });

  // ── computed: pageNumbers ─────────────────────────────────────────────────

  describe('pageNumbers', () => {
    it('returns [1] when only one page exists', () => {
      expect(store.pageNumbers()).toEqual([1]);
    });

    it('returns all page numbers when total is 7 or fewer pages', () => {
      piPeriodsSignal.set(
        Array.from({ length: 30 }, (_, i) => makePi({ id: `pi-${i}`, code: `PI-${i}` })),
      );
      expect(store.pageNumbers()).toContain(1);
      expect(store.pageNumbers()).toContain(3);
    });
  });
});
