import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { PiStore } from './pi.store';
import { PiService } from '@core/services/pi/pi.service';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { Pi, CreatePiInput } from '@core/types/pi.types';
import type { ScoringFramework } from '@core/types/configuration.types';

const makePi = (overrides: Partial<Pi> = {}): Pi => ({
  id: 'pi-1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'ACTIVE',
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
    load: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    activate: ReturnType<typeof vi.fn>;
    deactivate: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  let mockFrameworksService: {
    frameworks: ReturnType<typeof signal<ScoringFramework[]>>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    piPeriodsSignal = signal<Pi[]>([]);
    loadingSignal = signal(false);
    frameworksSignal = signal<ScoringFramework[]>([]);

    mockPiService = {
      piPeriods: piPeriodsSignal,
      loading: loadingSignal,
      load: vi.fn().mockResolvedValue(undefined),
      create: vi.fn().mockResolvedValue(undefined),
      activate: vi.fn().mockResolvedValue(undefined),
      deactivate: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    mockFrameworksService = {
      frameworks: frameworksSignal,
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        PiStore,
        { provide: PiService, useValue: mockPiService },
        { provide: ScoringFrameworksService, useValue: mockFrameworksService },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    store = TestBed.inject(PiStore);
  });

  afterEach(() => vi.clearAllMocks());

  // ── onInit hook ───────────────────────────────────────────────────────────

  it('calls piService.load on initialisation', () => {
    expect(mockPiService.load).toHaveBeenCalledTimes(1);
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
  });

  // ── filterByStatus ────────────────────────────────────────────────────────

  describe('filterByStatus', () => {
    it('sets statusFilter', async () => {
      await store.filterByStatus('ACTIVE');
      expect(store.statusFilter()).toBe('ACTIVE');
    });

    it('resets currentPage to 1', async () => {
      store.goToPage(2);
      await store.filterByStatus('ACTIVE');
      expect(store.currentPage()).toBe(1);
    });

    it('calls piService.load with the status', async () => {
      await store.filterByStatus('ACTIVE');
      expect(mockPiService.load).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'ACTIVE' }),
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

    it('shows error.message toast when create throws an Error', async () => {
      mockPiService.create.mockRejectedValue(new Error('Dates overlap.'));
      await store.createPi(makeCreateInput());
      expect(mockToast.error).toHaveBeenCalledWith('Dates overlap.');
    });

    it('shows fallback toast when create throws a non-Error', async () => {
      mockPiService.create.mockRejectedValue('unexpected');
      await store.createPi(makeCreateInput());
      expect(mockToast.error).toHaveBeenCalledWith('PI creation failed. Please try again.');
    });

    it('shows fallback toast when Error has empty message', async () => {
      mockPiService.create.mockRejectedValue(new Error('')); // NOSONAR - empty message is intentional to test fallback branch
      await store.createPi(makeCreateInput());
      expect(mockToast.error).toHaveBeenCalledWith('PI creation failed. Please try again.');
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

    it('shows error toast on failure', async () => {
      mockPiService.activate.mockRejectedValue(new Error('fail'));
      const pi = makePi({ id: 'pi-1', code: 'PI-25.1' });
      await store.activate(pi);
      expect(mockToast.error).toHaveBeenCalledWith('Failed to activate PI-25.1.');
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

    it('shows error toast on failure', async () => {
      mockPiService.deactivate.mockRejectedValue(new Error('fail'));
      const pi = makePi({ id: 'pi-2', code: 'PI-25.2' });
      await store.deactivate(pi);
      expect(mockToast.error).toHaveBeenCalledWith('Failed to deactivate PI-25.2.');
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

    it('shows error toast on failure', async () => {
      mockPiService.delete.mockRejectedValue(new Error('fail'));
      store.openDeleteConfirm(makePi({ id: 'pi-1', code: 'PI-25.1' }));
      await store.confirmDelete();
      expect(mockToast.error).toHaveBeenCalledWith('Failed to delete PI-25.1.');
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
        makePi({ id: 'pi-1', code: 'PI-25.1', status: 'ACTIVE' }),
        makePi({ id: 'pi-2', code: 'PI-25.2', status: 'UPCOMING' }),
        makePi({ id: 'pi-3', code: 'PI-24.4', status: 'ACTIVE' }),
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
      await store.filterByStatus('ACTIVE');
      expect(store.filteredPis().length).toBe(1);
      expect(store.filteredPis()[0].code).toBe('PI-25.1');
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
});
