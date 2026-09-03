import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { GlobalMetricsStore } from './global-metrics.store';
import { GlobalMetricsService } from '@core/services/configurations/global-metrics.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { GlobalMetric } from '@core/types/configuration.types';

const makeMetric = (overrides: Partial<GlobalMetric> = {}): GlobalMetric => ({
  id: 'm-1',
  name: 'Delivery',
  status: 'Active',
  ...overrides,
});

describe('GlobalMetricsStore', () => {
  let store: InstanceType<typeof GlobalMetricsStore>;
  let tableRowsSignal: ReturnType<typeof signal<GlobalMetric[]>>;
  let mockService: {
    metrics: ReturnType<typeof signal<readonly GlobalMetric[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    searchQuery: ReturnType<typeof signal<string>>;
    selectedStatus: ReturnType<typeof signal<string>>;
    tableRows: ReturnType<typeof signal<GlobalMetric[]>>;
    tableLoading: ReturnType<typeof signal<boolean>>;
    tableMeta: ReturnType<
      typeof signal<{ totalElements: number; totalPages: number; currentPage: number }>
    >;
    currentPage: ReturnType<typeof signal<number>>;
    pageSize: ReturnType<typeof signal<number>>;
    totalPages: ReturnType<typeof signal<number>>;
    pageRangeEnd: ReturnType<typeof signal<number>>;
    pageNumbers: ReturnType<typeof signal<(number | '...')[]>>;
    loadTablePage: ReturnType<typeof vi.fn>;
    search: ReturnType<typeof vi.fn>;
    filterByStatus: ReturnType<typeof vi.fn>;
    add: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    deactivate: ReturnType<typeof vi.fn>;
    activate: ReturnType<typeof vi.fn>;
    updateLocalName: ReturnType<typeof vi.fn>;
    goToPage: ReturnType<typeof vi.fn>;
    nextPage: ReturnType<typeof vi.fn>;
    prevPage: ReturnType<typeof vi.fn>;
    setPageSize: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    tableRowsSignal = signal<GlobalMetric[]>([]);

    mockService = {
      metrics: signal<readonly GlobalMetric[]>([]),
      loading: signal(false),
      searchQuery: signal(''),
      selectedStatus: signal('Active'),
      tableRows: tableRowsSignal,
      tableLoading: signal(false),
      tableMeta: signal({ totalElements: 0, totalPages: 1, currentPage: 0 }),
      currentPage: signal(1),
      pageSize: signal(10),
      totalPages: signal(1),
      pageRangeEnd: signal(0),
      pageNumbers: signal([1]),
      loadTablePage: vi.fn().mockResolvedValue(undefined),
      search: vi.fn(),
      filterByStatus: vi.fn(),
      add: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockResolvedValue(undefined),
      deactivate: vi.fn().mockResolvedValue(undefined),
      activate: vi.fn().mockResolvedValue(undefined),
      updateLocalName: vi.fn(),
      goToPage: vi.fn(),
      nextPage: vi.fn(),
      prevPage: vi.fn(),
      setPageSize: vi.fn(),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        GlobalMetricsStore,
        { provide: GlobalMetricsService, useValue: mockService },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    store = TestBed.inject(GlobalMetricsStore);
  });

  afterEach(() => vi.clearAllMocks());

  // ── Initial state ─────────────────────────────────────────────────────────

  it('initialises with searchQuery reflecting the service signal', () => {
    expect(store.searchQuery()).toBe('');
  });

  it('initialises with selectedStatus defaulting to Active', () => {
    expect(store.selectedStatus()).toBe('Active');
  });

  it('initialises with null editingRowId', () => {
    expect(store.editingRowId()).toBeNull();
  });

  it('initialises with null openMenuId', () => {
    expect(store.openMenuId()).toBeNull();
  });

  it('initialises showAddModal as false', () => {
    expect(store.showAddModal()).toBe(false);
  });

  it('calls service.loadTablePage on init', () => {
    expect(mockService.loadTablePage).toHaveBeenCalledOnce();
  });

  // ── search / filterByStatus (delegated to the service, which fetches server-side) ──

  describe('search', () => {
    it('delegates to service.search', () => {
      store.search('quality');
      expect(mockService.search).toHaveBeenCalledWith('quality');
    });

    it('searchQuery reflects the service signal', () => {
      mockService.searchQuery.set('quality');
      expect(store.searchQuery()).toBe('quality');
    });
  });

  describe('filterByStatus', () => {
    it('delegates to service.filterByStatus', () => {
      store.filterByStatus('Deactivated');
      expect(mockService.filterByStatus).toHaveBeenCalledWith('Deactivated');
    });

    it('selectedStatus reflects the service signal', () => {
      mockService.selectedStatus.set('Deactivated');
      expect(store.selectedStatus()).toBe('Deactivated');
    });
  });

  // ── pagination (delegated to the service) ────────────────────────────────

  describe('goToPage / nextPage / prevPage / setPageSize', () => {
    it('goToPage delegates to service.goToPage', () => {
      store.goToPage(4);
      expect(mockService.goToPage).toHaveBeenCalledWith(4);
    });

    it('nextPage delegates to service.nextPage', () => {
      store.nextPage();
      expect(mockService.nextPage).toHaveBeenCalledOnce();
    });

    it('prevPage delegates to service.prevPage', () => {
      store.prevPage();
      expect(mockService.prevPage).toHaveBeenCalledOnce();
    });

    it('setPageSize delegates to service.setPageSize', () => {
      store.setPageSize(25);
      expect(mockService.setPageSize).toHaveBeenCalledWith(25);
    });

    it('currentPage reflects the service signal', () => {
      mockService.currentPage.set(3);
      expect(store.currentPage()).toBe(3);
    });

    it('totalPages reflects the service signal', () => {
      mockService.totalPages.set(2);
      expect(store.totalPages()).toBe(2);
    });
  });

  // ── editing row ───────────────────────────────────────────────────────────

  describe('setEditingRow', () => {
    it('sets editingRowId to the given id', () => {
      store.setEditingRow('m-1');
      expect(store.editingRowId()).toBe('m-1');
    });

    it('clears editingRowId when null is passed', () => {
      store.setEditingRow('m-1');
      store.setEditingRow(null);
      expect(store.editingRowId()).toBeNull();
    });
  });

  // ── menu ──────────────────────────────────────────────────────────────────

  describe('toggleMenu', () => {
    it('opens the menu for the given id', () => {
      store.toggleMenu('m-1');
      expect(store.openMenuId()).toBe('m-1');
    });

    it('closes the menu when toggled again', () => {
      store.toggleMenu('m-1');
      store.toggleMenu('m-1');
      expect(store.openMenuId()).toBeNull();
    });

    it('switches to a different menu id', () => {
      store.toggleMenu('m-1');
      store.toggleMenu('m-2');
      expect(store.openMenuId()).toBe('m-2');
    });
  });

  describe('closeMenu', () => {
    it('sets openMenuId to null', () => {
      store.toggleMenu('m-1');
      store.closeMenu();
      expect(store.openMenuId()).toBeNull();
    });
  });

  // ── add modal ─────────────────────────────────────────────────────────────

  describe('openAddModal / closeAddModal', () => {
    it('openAddModal sets showAddModal to true', () => {
      store.openAddModal();
      expect(store.showAddModal()).toBe(true);
    });

    it('closeAddModal sets showAddModal to false', () => {
      store.openAddModal();
      store.closeAddModal();
      expect(store.showAddModal()).toBe(false);
    });
  });

  // ── updateMetricName ──────────────────────────────────────────────────────

  describe('updateMetricName', () => {
    it('delegates to service.updateLocalName', () => {
      store.updateMetricName('m-1', 'New Name');
      expect(mockService.updateLocalName).toHaveBeenCalledWith('m-1', 'New Name');
    });
  });

  // ── commitMetric ──────────────────────────────────────────────────────────

  describe('commitMetric', () => {
    it('does nothing when editingRowId is null', async () => {
      await store.commitMetric();
      expect(mockService.update).not.toHaveBeenCalled();
    });

    it('does nothing when metric is not found', async () => {
      store.setEditingRow('missing-id');
      await store.commitMetric();
      expect(mockService.update).not.toHaveBeenCalled();
    });

    it('calls service.update with id and name on success', async () => {
      mockService.metrics.set([makeMetric({ id: 'm-1', name: 'Delivery' })]);
      store.setEditingRow('m-1');
      await store.commitMetric();
      expect(mockService.update).toHaveBeenCalledWith('m-1', 'Delivery');
    });

    it('shows success toast on successful update', async () => {
      mockService.metrics.set([makeMetric({ id: 'm-1', name: 'Delivery' })]);
      store.setEditingRow('m-1');
      await store.commitMetric();
      expect(mockToast.success).toHaveBeenCalledWith('Metric updated successfully');
    });

    it('clears editingRowId after success', async () => {
      mockService.metrics.set([makeMetric({ id: 'm-1', name: 'Delivery' })]);
      store.setEditingRow('m-1');
      await store.commitMetric();
      expect(store.editingRowId()).toBeNull();
    });

    it('still clears editingRowId after failure', async () => {
      mockService.metrics.set([makeMetric({ id: 'm-1', name: 'Delivery' })]);
      mockService.update.mockRejectedValue(new Error('network error'));
      store.setEditingRow('m-1');
      await store.commitMetric();
      expect(store.editingRowId()).toBeNull();
    });
  });

  // ── add ───────────────────────────────────────────────────────────────────

  describe('add', () => {
    it('calls service.add with the provided name', async () => {
      await store.add('Governance');
      expect(mockService.add).toHaveBeenCalledWith('Governance');
    });

    it('shows success toast on success', async () => {
      await store.add('Governance');
      expect(mockToast.success).toHaveBeenCalledWith('Metric created successfully');
    });

    it('closes the add modal after success', async () => {
      store.openAddModal();
      await store.add('Governance');
      expect(store.showAddModal()).toBe(false);
    });

    it('still closes the add modal after failure', async () => {
      store.openAddModal();
      mockService.add.mockRejectedValue(new Error('failed'));
      await store.add('Governance');
      expect(store.showAddModal()).toBe(false);
    });
  });

  // ── deactivate ────────────────────────────────────────────────────────────

  describe('deactivate', () => {
    it('calls service.deactivate with the given id', async () => {
      await store.deactivate('m-1');
      expect(mockService.deactivate).toHaveBeenCalledWith('m-1');
    });

    it('does not show a success toast', async () => {
      await store.deactivate('m-1');
      expect(mockToast.success).not.toHaveBeenCalled();
    });
  });

  // ── activate ──────────────────────────────────────────────────────────────

  describe('activate', () => {
    it('calls service.activate with the given id', async () => {
      await store.activate('m-1');
      expect(mockService.activate).toHaveBeenCalledWith('m-1');
    });

    it('does not show a success toast', async () => {
      await store.activate('m-1');
      expect(mockToast.success).not.toHaveBeenCalled();
    });
  });

  // ── computed: filteredMetrics / paginatedMetrics ──────────────────────────
  // Search and status filtering happen server-side (via GlobalMetricsService), so these
  // computeds are now a direct pass-through of whatever page the service last loaded.

  describe('filteredMetrics / paginatedMetrics', () => {
    it('mirror service.tableRows() as-is', () => {
      tableRowsSignal.set([
        makeMetric({ id: 'm-1', name: 'Delivery', status: 'Active' }),
        makeMetric({ id: 'm-3', name: 'Governance', status: 'Deactivated' }),
      ]);
      expect(store.filteredMetrics().length).toBe(2);
      expect(store.paginatedMetrics()).toEqual(store.filteredMetrics());
    });

    it('reflects an empty page as an empty array', () => {
      tableRowsSignal.set([]);
      expect(store.filteredMetrics()).toEqual([]);
      expect(store.paginatedMetrics()).toEqual([]);
    });
  });
});
