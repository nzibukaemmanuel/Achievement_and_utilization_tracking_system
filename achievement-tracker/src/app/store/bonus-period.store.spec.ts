import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { BonusPeriodStore } from './bonus-period.store';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
import type {
  BonusPeriodListItem,
  CreateBonusPeriodInput,
  UpdateBonusPeriodInput,
} from '@core/types/bonus-period.types';
import type { Pi } from '@core/types/pi.types';

const makeBonusPeriod = (overrides: Partial<BonusPeriodListItem> = {}): BonusPeriodListItem => ({
  id: 'bp-1',
  code: 'BP-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'ACTIVE',
  createdAt: '2025-01-01',
  updatedAt: '2025-01-01',
  ...overrides,
});

const makePi = (overrides: Partial<Pi> = {}): Pi => ({
  id: 'pi-1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'COMPLETED',
  ...overrides,
});

const makeCreateInput = (): CreateBonusPeriodInput => ({
  startDate: new Date('2025-04-01'),
  endDate: new Date('2025-06-30'),
});

const makeUpdateInput = (): UpdateBonusPeriodInput => ({
  startDate: new Date('2025-04-01'),
  endDate: new Date('2025-06-30'),
});

describe('BonusPeriodStore', () => {
  let store: InstanceType<typeof BonusPeriodStore>;
  let bonusPeriodsSignal: ReturnType<typeof signal<BonusPeriodListItem[]>>;
  let loadingSignal: ReturnType<typeof signal<boolean>>;
  let piPeriodsSignal: ReturnType<typeof signal<Pi[]>>;
  let mockBonusPeriodService: {
    bonusPeriods: ReturnType<typeof signal<BonusPeriodListItem[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    activate: ReturnType<typeof vi.fn>;
    finalize: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    assignPiPeriod: ReturnType<typeof vi.fn>;
    unassignPiPeriod: ReturnType<typeof vi.fn>;
    getById: ReturnType<typeof vi.fn>;
    listAll: ReturnType<typeof vi.fn>;
  };
  let mockPiService: {
    piPeriods: ReturnType<typeof signal<Pi[]>>;
    load: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    bonusPeriodsSignal = signal<BonusPeriodListItem[]>([]);
    loadingSignal = signal(false);
    piPeriodsSignal = signal<Pi[]>([]);

    mockBonusPeriodService = {
      bonusPeriods: bonusPeriodsSignal,
      loading: loadingSignal,
      load: vi.fn().mockResolvedValue(undefined),
      create: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockResolvedValue(undefined),
      activate: vi.fn().mockResolvedValue(undefined),
      finalize: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
      assignPiPeriod: vi.fn().mockResolvedValue(undefined),
      unassignPiPeriod: vi.fn().mockResolvedValue(undefined),
      getById: vi.fn().mockResolvedValue({ id: 'bp-1', piPeriod: null }),
      listAll: vi.fn().mockResolvedValue([]),
    };
    mockPiService = {
      piPeriods: piPeriodsSignal,
      load: vi.fn().mockResolvedValue(undefined),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        BonusPeriodStore,
        { provide: BonusPeriodService, useValue: mockBonusPeriodService },
        { provide: PiService, useValue: mockPiService },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    store = TestBed.inject(BonusPeriodStore);
  });

  afterEach(() => vi.clearAllMocks());

  // ── onInit hook ───────────────────────────────────────────────────────────

  it('calls bonusPeriodService.load on initialisation', () => {
    expect(mockBonusPeriodService.load).toHaveBeenCalledTimes(1);
  });

  it('loads only completed PI periods on initialisation', () => {
    expect(mockPiService.load).toHaveBeenCalledWith({ status: 'COMPLETED' });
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

  it('initialises pendingDeleteBonusPeriod as null', () => {
    expect(store.pendingDeleteBonusPeriod()).toBeNull();
  });

  // ── loading computed ──────────────────────────────────────────────────────

  it('loading reflects bonusPeriodService.loading', () => {
    loadingSignal.set(true);
    expect(store.loading()).toBe(true);
    loadingSignal.set(false);
    expect(store.loading()).toBe(false);
  });

  // ── setSearchQuery ────────────────────────────────────────────────────────

  describe('setSearchQuery', () => {
    it('sets searchQuery without triggering a load', () => {
      const callsBefore = mockBonusPeriodService.load.mock.calls.length;
      store.setSearchQuery('BP-25');
      expect(store.searchQuery()).toBe('BP-25');
      expect(mockBonusPeriodService.load.mock.calls.length).toBe(callsBefore);
    });

    it('resets currentPage to 1', () => {
      store.goToPage(3);
      store.setSearchQuery('BP-25');
      expect(store.currentPage()).toBe(1);
    });
  });

  // ── filterByStatus ────────────────────────────────────────────────────────

  describe('filterByStatus', () => {
    it('sets statusFilter', () => {
      store.filterByStatus('ACTIVE');
      expect(store.statusFilter()).toBe('ACTIVE');
    });

    it('resets currentPage to 1', () => {
      store.goToPage(2);
      store.filterByStatus('ACTIVE');
      expect(store.currentPage()).toBe(1);
    });
  });

  // ── date range filter ─────────────────────────────────────────────────────

  describe('setDateRangeStart / setDateRangeEnd', () => {
    beforeEach(() => {
      bonusPeriodsSignal.set([
        makeBonusPeriod({
          id: 'bp-1',
          code: 'BP-25.1',
          startDate: '2025-01-01',
          endDate: '2025-03-31',
        }),
        makeBonusPeriod({
          id: 'bp-2',
          code: 'BP-25.2',
          startDate: '2025-04-01',
          endDate: '2025-06-30',
        }),
        makeBonusPeriod({
          id: 'bp-3',
          code: 'BP-25.3',
          startDate: '2025-07-01',
          endDate: '2025-09-30',
        }),
      ]);
    });

    it('filters out periods that end before the selected start-of-range date', () => {
      store.setDateRangeStart(new Date('2025-04-01'));
      expect(store.filteredBonusPeriods().map((bp) => bp.id)).toEqual(['bp-2', 'bp-3']);
    });

    it('filters out periods that start after the selected end-of-range date', () => {
      store.setDateRangeEnd(new Date('2025-06-30'));
      expect(store.filteredBonusPeriods().map((bp) => bp.id)).toEqual(['bp-1', 'bp-2']);
    });

    it('combines start and end of range to select periods overlapping the window', () => {
      store.setDateRangeStart(new Date('2025-04-01'));
      store.setDateRangeEnd(new Date('2025-06-30'));
      expect(store.filteredBonusPeriods().map((bp) => bp.id)).toEqual(['bp-2']);
    });

    it('clears the filter when passed null', () => {
      store.setDateRangeStart(new Date('2025-07-01'));
      store.setDateRangeStart(null);
      expect(store.filteredBonusPeriods()).toHaveLength(3);
    });

    it('resets currentPage to 1', () => {
      store.goToPage(2);
      store.setDateRangeStart(new Date('2025-04-01'));
      expect(store.currentPage()).toBe(1);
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
    it('increments currentPage when below totalPages', () => {
      bonusPeriodsSignal.set(
        Array.from({ length: 11 }, (_, i) => makeBonusPeriod({ id: `bp-${i}`, code: `BP-${i}` })),
      );
      store.goToPage(1);
      store.nextPage();
      expect(store.currentPage()).toBe(2);
    });

    it('does not exceed totalPages', () => {
      bonusPeriodsSignal.set([makeBonusPeriod()]);
      store.goToPage(1);
      store.nextPage();
      expect(store.currentPage()).toBe(1);
    });
  });

  describe('prevPage', () => {
    it('decrements currentPage when above 1', () => {
      bonusPeriodsSignal.set(
        Array.from({ length: 11 }, (_, i) => makeBonusPeriod({ id: `bp-${i}`, code: `BP-${i}` })),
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
      store.toggleMenu('bp-1');
      expect(store.openMenuId()).toBe('bp-1');
    });

    it('closes menu when toggled again', () => {
      store.toggleMenu('bp-1');
      store.toggleMenu('bp-1');
      expect(store.openMenuId()).toBeNull();
    });

    it('switches to a different id', () => {
      store.toggleMenu('bp-1');
      store.toggleMenu('bp-2');
      expect(store.openMenuId()).toBe('bp-2');
    });
  });

  describe('closeMenu', () => {
    it('sets openMenuId to null', () => {
      store.toggleMenu('bp-1');
      store.closeMenu();
      expect(store.openMenuId()).toBeNull();
    });
  });

  // ── createBonusPeriod ─────────────────────────────────────────────────────

  describe('createBonusPeriod', () => {
    it('calls bonusPeriodService.create with the input', async () => {
      const input = makeCreateInput();
      await store.createBonusPeriod(input);
      expect(mockBonusPeriodService.create).toHaveBeenCalledWith(input);
    });

    it('shows success toast on success', async () => {
      await store.createBonusPeriod(makeCreateInput());
      expect(mockToast.success).toHaveBeenCalledWith('Bonus period created successfully');
    });

    it('propagates the error without showing a success toast', async () => {
      mockBonusPeriodService.create.mockRejectedValue(new Error('GraphQL error'));
      await expect(store.createBonusPeriod(makeCreateInput())).rejects.toThrow('GraphQL error');
      expect(mockToast.success).not.toHaveBeenCalled();
    });
  });

  // ── updateBonusPeriod ─────────────────────────────────────────────────────

  describe('updateBonusPeriod', () => {
    it('calls bonusPeriodService.update with the id and input', async () => {
      const input = makeUpdateInput();
      await store.updateBonusPeriod('bp-1', input);
      expect(mockBonusPeriodService.update).toHaveBeenCalledWith('bp-1', input);
    });

    it('shows success toast on success', async () => {
      await store.updateBonusPeriod('bp-1', makeUpdateInput());
      expect(mockToast.success).toHaveBeenCalledWith('Bonus period updated successfully');
    });

    it('propagates the error without showing a success toast', async () => {
      mockBonusPeriodService.update.mockRejectedValue(new Error('GraphQL error'));
      await expect(store.updateBonusPeriod('bp-1', makeUpdateInput())).rejects.toThrow(
        'GraphQL error',
      );
      expect(mockToast.success).not.toHaveBeenCalled();
    });

    it.each(['UPCOMING', 'ACTIVE'] as const)(
      'allows editing a bonus period with status %s',
      async (status) => {
        bonusPeriodsSignal.set([makeBonusPeriod({ id: 'bp-1', status })]);
        await store.updateBonusPeriod('bp-1', makeUpdateInput());
        expect(mockBonusPeriodService.update).toHaveBeenCalledWith('bp-1', makeUpdateInput());
      },
    );

    it.each(['COMPUTING', 'FINALIZED'] as const)(
      'rejects editing a bonus period with status %s',
      async (status) => {
        bonusPeriodsSignal.set([makeBonusPeriod({ id: 'bp-1', status })]);
        await store.updateBonusPeriod('bp-1', makeUpdateInput());
        expect(mockBonusPeriodService.update).not.toHaveBeenCalled();
        expect(mockToast.error).toHaveBeenCalledWith(
          'Only a bonus period that is Upcoming or Active can be edited.',
        );
      },
    );
  });

  // ── assignPiPeriod ────────────────────────────────────────────────────────

  describe('assignPiPeriod', () => {
    it('calls bonusPeriodService.assignPiPeriod with the ids', async () => {
      await store.assignPiPeriod('bp-1', 'pi-1');
      expect(mockBonusPeriodService.assignPiPeriod).toHaveBeenCalledWith('bp-1', 'pi-1');
    });

    it('shows success toast on success', async () => {
      await store.assignPiPeriod('bp-1', 'pi-1');
      expect(mockToast.success).toHaveBeenCalledWith('PI period assigned successfully.');
    });

    it('propagates the error without showing a success toast', async () => {
      mockBonusPeriodService.assignPiPeriod.mockRejectedValue(new Error('Network error'));
      await expect(store.assignPiPeriod('bp-1', 'pi-1')).rejects.toThrow('Network error');
      expect(mockToast.success).not.toHaveBeenCalled();
    });
  });

  // ── unassignPiPeriod ──────────────────────────────────────────────────────

  describe('unassignPiPeriod', () => {
    it('calls bonusPeriodService.unassignPiPeriod with the id', async () => {
      await store.unassignPiPeriod('bp-1');
      expect(mockBonusPeriodService.unassignPiPeriod).toHaveBeenCalledWith('bp-1');
    });

    it('shows success toast on success', async () => {
      await store.unassignPiPeriod('bp-1');
      expect(mockToast.success).toHaveBeenCalledWith('PI period unassigned.');
    });

    it('propagates the error without showing a success toast', async () => {
      mockBonusPeriodService.unassignPiPeriod.mockRejectedValue(new Error('Network error'));
      await expect(store.unassignPiPeriod('bp-1')).rejects.toThrow('Network error');
      expect(mockToast.success).not.toHaveBeenCalled();
    });
  });

  // ── getAssignedPiPeriodId ─────────────────────────────────────────────────

  describe('getAssignedPiPeriodId', () => {
    it('returns the assigned PI period id', async () => {
      mockBonusPeriodService.getById.mockResolvedValue({
        id: 'bp-1',
        piPeriod: { id: 'pi-1', code: 'PI-25.1' },
      });
      await expect(store.getAssignedPiPeriodId('bp-1')).resolves.toBe('pi-1');
    });

    it('returns null when no PI period is assigned', async () => {
      mockBonusPeriodService.getById.mockResolvedValue({ id: 'bp-1', piPeriod: null });
      await expect(store.getAssignedPiPeriodId('bp-1')).resolves.toBeNull();
    });
  });

  // ── getPiPeriodsInUse ─────────────────────────────────────────────────────

  describe('getPiPeriodsInUse', () => {
    it('collects the PI period ids assigned to other bonus periods', async () => {
      mockBonusPeriodService.listAll.mockResolvedValue([
        makeBonusPeriod({ id: 'bp-1' }),
        makeBonusPeriod({ id: 'bp-2' }),
        makeBonusPeriod({ id: 'bp-3' }),
      ]);
      mockBonusPeriodService.getById.mockImplementation((id: string) =>
        Promise.resolve(
          id === 'bp-2'
            ? { id, piPeriod: { id: 'pi-1', code: 'PI-25.1' } }
            : { id, piPeriod: null },
        ),
      );

      const result = await store.getPiPeriodsInUse('bp-1');

      expect(result).toEqual(new Set(['pi-1']));
      expect(mockBonusPeriodService.getById).toHaveBeenCalledWith('bp-2');
      expect(mockBonusPeriodService.getById).toHaveBeenCalledWith('bp-3');
    });

    it('excludes the given bonus period from the lookup', async () => {
      mockBonusPeriodService.listAll.mockResolvedValue([makeBonusPeriod({ id: 'bp-1' })]);

      await store.getPiPeriodsInUse('bp-1');

      expect(mockBonusPeriodService.getById).not.toHaveBeenCalled();
    });

    it('returns an empty set when no other bonus period has a PI assigned', async () => {
      mockBonusPeriodService.listAll.mockResolvedValue([
        makeBonusPeriod({ id: 'bp-1' }),
        makeBonusPeriod({ id: 'bp-2' }),
      ]);
      mockBonusPeriodService.getById.mockResolvedValue({ id: 'bp-2', piPeriod: null });

      const result = await store.getPiPeriodsInUse('bp-1');

      expect(result.size).toBe(0);
    });

    it('checks bonus periods beyond the first loaded page, not just store.bonusPeriods()', async () => {
      // store.bonusPeriods() only ever holds one server page (PAGE_SIZE items);
      // listAll() must be used so a conflict outside that page is still caught live.
      bonusPeriodsSignal.set([makeBonusPeriod({ id: 'bp-1' })]);
      mockBonusPeriodService.listAll.mockResolvedValue([
        makeBonusPeriod({ id: 'bp-1' }),
        makeBonusPeriod({ id: 'bp-11' }),
      ]);
      mockBonusPeriodService.getById.mockImplementation((id: string) =>
        Promise.resolve(
          id === 'bp-11'
            ? { id, piPeriod: { id: 'pi-9', code: 'PI-25.9' } }
            : { id, piPeriod: null },
        ),
      );

      const result = await store.getPiPeriodsInUse('bp-1');

      expect(mockBonusPeriodService.getById).toHaveBeenCalledWith('bp-11');
      expect(result).toEqual(new Set(['pi-9']));
    });
  });

  // ── activate ──────────────────────────────────────────────────────────────

  describe('activate', () => {
    it('calls bonusPeriodService.activate with the id', async () => {
      const bonusPeriod = makeBonusPeriod({ id: 'bp-1', code: 'BP-25.1' });
      await store.activate(bonusPeriod);
      expect(mockBonusPeriodService.activate).toHaveBeenCalledWith('bp-1');
    });

    it('shows success toast with the code', async () => {
      const bonusPeriod = makeBonusPeriod({ id: 'bp-1', code: 'BP-25.1' });
      await store.activate(bonusPeriod);
      expect(mockToast.success).toHaveBeenCalledWith('BP-25.1 activated successfully.');
    });

    it('propagates the error without showing a success toast', async () => {
      mockBonusPeriodService.activate.mockRejectedValue(new Error('Network error'));
      await expect(store.activate(makeBonusPeriod())).rejects.toThrow('Network error');
      expect(mockToast.success).not.toHaveBeenCalled();
    });
  });

  // ── finalize ──────────────────────────────────────────────────────────────

  describe('finalize', () => {
    it('calls bonusPeriodService.finalize with the id when status is COMPUTING', async () => {
      const bonusPeriod = makeBonusPeriod({ id: 'bp-3', code: 'BP-25.3', status: 'COMPUTING' });
      await store.finalize(bonusPeriod);
      expect(mockBonusPeriodService.finalize).toHaveBeenCalledWith('bp-3');
    });

    it('shows success toast with the code', async () => {
      const bonusPeriod = makeBonusPeriod({ id: 'bp-3', code: 'BP-25.3', status: 'COMPUTING' });
      await store.finalize(bonusPeriod);
      expect(mockToast.success).toHaveBeenCalledWith('BP-25.3 finalized successfully.');
    });

    it('propagates the error without showing a success toast', async () => {
      mockBonusPeriodService.finalize.mockRejectedValue(new Error('Network error'));
      await expect(store.finalize(makeBonusPeriod({ status: 'COMPUTING' }))).rejects.toThrow(
        'Network error',
      );
      expect(mockToast.success).not.toHaveBeenCalled();
    });

    it.each(['UPCOMING', 'ACTIVE', 'FINALIZED'] as const)(
      'rejects finalizing a bonus period with status %s',
      async (status) => {
        const bonusPeriod = makeBonusPeriod({ id: 'bp-4', code: 'BP-25.4', status });
        await store.finalize(bonusPeriod);
        expect(mockBonusPeriodService.finalize).not.toHaveBeenCalled();
        expect(mockToast.error).toHaveBeenCalledWith(
          'Only a bonus period in Computing status can be finalized.',
        );
      },
    );
  });

  // ── openDeleteConfirm / cancelDelete ─────────────────────────────────────

  describe('openDeleteConfirm / cancelDelete', () => {
    it('openDeleteConfirm sets pendingDeleteBonusPeriod', () => {
      const bonusPeriod = makeBonusPeriod();
      store.openDeleteConfirm(bonusPeriod);
      expect(store.pendingDeleteBonusPeriod()?.id).toBe('bp-1');
    });

    it('cancelDelete clears pendingDeleteBonusPeriod', () => {
      store.openDeleteConfirm(makeBonusPeriod());
      store.cancelDelete();
      expect(store.pendingDeleteBonusPeriod()).toBeNull();
    });
  });

  // ── confirmDelete ─────────────────────────────────────────────────────────

  describe('confirmDelete', () => {
    it('clears pendingDeleteBonusPeriod immediately', async () => {
      store.openDeleteConfirm(makeBonusPeriod());
      await store.confirmDelete();
      expect(store.pendingDeleteBonusPeriod()).toBeNull();
    });

    it('does nothing if pendingDeleteBonusPeriod was already null', async () => {
      await store.confirmDelete();
      expect(mockBonusPeriodService.delete).not.toHaveBeenCalled();
    });

    it('calls bonusPeriodService.delete with the id', async () => {
      const bonusPeriod = makeBonusPeriod({ id: 'bp-1', code: 'BP-25.1' });
      store.openDeleteConfirm(bonusPeriod);
      await store.confirmDelete();
      expect(mockBonusPeriodService.delete).toHaveBeenCalledWith('bp-1');
    });

    it('shows success toast with the code', async () => {
      store.openDeleteConfirm(makeBonusPeriod({ id: 'bp-1', code: 'BP-25.1' }));
      await store.confirmDelete();
      expect(mockToast.success).toHaveBeenCalledWith('BP-25.1 deleted successfully.');
    });

    it('propagates the error without showing a success toast', async () => {
      mockBonusPeriodService.delete.mockRejectedValue(new Error('Network error'));
      store.openDeleteConfirm(makeBonusPeriod());
      await expect(store.confirmDelete()).rejects.toThrow('Network error');
      expect(mockToast.success).not.toHaveBeenCalled();
    });
  });

  // ── computed: piOptions ───────────────────────────────────────────────────

  describe('piOptions', () => {
    it('maps completed PI periods to value/label pairs', () => {
      piPeriodsSignal.set([
        makePi({ id: 'pi-1', code: 'PI-25.1', status: 'COMPLETED' }),
        makePi({ id: 'pi-2', code: 'PI-25.2', status: 'COMPLETED' }),
      ]);
      const options = store.piOptions();
      expect(options).toEqual([
        { value: 'pi-1', label: 'PI-25.1' },
        { value: 'pi-2', label: 'PI-25.2' },
      ]);
    });

    it('excludes PI periods that are not completed', () => {
      piPeriodsSignal.set([makePi({ id: 'pi-1', code: 'PI-25.1', status: 'ONGOING' })]);
      expect(store.piOptions()).toEqual([]);
    });

    it('returns empty array when no PI periods exist', () => {
      expect(store.piOptions()).toEqual([]);
    });
  });

  // ── computed: filteredBonusPeriods ────────────────────────────────────────

  describe('filteredBonusPeriods', () => {
    beforeEach(() => {
      bonusPeriodsSignal.set([
        makeBonusPeriod({ id: 'bp-1', code: 'BP-25.1', status: 'ACTIVE' }),
        makeBonusPeriod({ id: 'bp-2', code: 'BP-25.2', status: 'UPCOMING' }),
        makeBonusPeriod({ id: 'bp-3', code: 'BP-24.4', status: 'ACTIVE' }),
      ]);
    });

    it('returns all bonus periods with no filters', () => {
      expect(store.filteredBonusPeriods().length).toBe(3);
    });

    it('filters by searchQuery (case-insensitive)', () => {
      store.setSearchQuery('bp-25');
      expect(store.filteredBonusPeriods().length).toBe(2);
    });

    it('filters by statusFilter', () => {
      store.filterByStatus('UPCOMING');
      expect(store.filteredBonusPeriods().length).toBe(1);
      expect(store.filteredBonusPeriods()[0].code).toBe('BP-25.2');
    });

    it('combines search and status filters', () => {
      store.setSearchQuery('BP-25');
      store.filterByStatus('ACTIVE');
      expect(store.filteredBonusPeriods().length).toBe(1);
      expect(store.filteredBonusPeriods()[0].code).toBe('BP-25.1');
    });

    it('returns empty array when no bonus periods match', () => {
      store.setSearchQuery('NONEXISTENT');
      expect(store.filteredBonusPeriods().length).toBe(0);
    });
  });

  // ── computed: totalElements ───────────────────────────────────────────────

  describe('totalElements', () => {
    it('reflects the count of filtered bonus periods', () => {
      bonusPeriodsSignal.set([makeBonusPeriod(), makeBonusPeriod({ id: 'bp-2', code: 'BP-25.2' })]);
      expect(store.totalElements()).toBe(2);
    });

    it('is 0 when no bonus periods exist', () => {
      expect(store.totalElements()).toBe(0);
    });
  });

  // ── computed: totalPages / paginatedBonusPeriods ─────────────────────────

  describe('paginatedBonusPeriods', () => {
    it('totalPages is 1 when list is empty', () => {
      expect(store.totalPages()).toBe(1);
    });

    it('returns first 10 items on page 1', () => {
      bonusPeriodsSignal.set(
        Array.from({ length: 11 }, (_, i) => makeBonusPeriod({ id: `bp-${i}`, code: `BP-${i}` })),
      );
      expect(store.paginatedBonusPeriods().length).toBe(10);
    });

    it('returns remaining items on page 2', () => {
      bonusPeriodsSignal.set(
        Array.from({ length: 11 }, (_, i) => makeBonusPeriod({ id: `bp-${i}`, code: `BP-${i}` })),
      );
      store.goToPage(2);
      expect(store.paginatedBonusPeriods().length).toBe(1);
    });
  });

  // ── computed: pageRangeEnd ────────────────────────────────────────────────

  describe('pageRangeEnd', () => {
    it('is 0 when list is empty', () => {
      expect(store.pageRangeEnd()).toBe(0);
    });

    it('returns 10 on page 1 with 11 items', () => {
      bonusPeriodsSignal.set(
        Array.from({ length: 11 }, (_, i) => makeBonusPeriod({ id: `bp-${i}`, code: `BP-${i}` })),
      );
      expect(store.pageRangeEnd()).toBe(10);
    });

    it('returns total count on last page', () => {
      bonusPeriodsSignal.set(
        Array.from({ length: 11 }, (_, i) => makeBonusPeriod({ id: `bp-${i}`, code: `BP-${i}` })),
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
      bonusPeriodsSignal.set(
        Array.from({ length: 30 }, (_, i) => makeBonusPeriod({ id: `bp-${i}`, code: `BP-${i}` })),
      );
      expect(store.pageNumbers()).toContain(1);
      expect(store.pageNumbers()).toContain(3);
    });
  });
});
