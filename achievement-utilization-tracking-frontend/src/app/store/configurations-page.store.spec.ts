import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { signal } from '@angular/core';
import { ConfigurationsPageStore } from './configurations-page.store';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { ScoringFramework } from '@core/types/configuration.types';

const makeFramework = (overrides: Partial<ScoringFramework> = {}): ScoringFramework => ({
  id: 'fw-1',
  name: 'Standard',
  weights: {},
  createdAt: '1 Jan 2025',
  createdBy: 'Admin',
  status: 'Active',
  ...overrides,
});

describe('ConfigurationsPageStore', () => {
  let store: InstanceType<typeof ConfigurationsPageStore>;
  let mockService: {
    frameworks: ReturnType<typeof signal<ScoringFramework[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    tableRows: ReturnType<typeof signal<ScoringFramework[]>>;
    tableLoading: ReturnType<typeof signal<boolean>>;
    tableMeta: ReturnType<
      typeof signal<{ totalElements: number; totalPages: number; currentPage: number }>
    >;
    currentPage: ReturnType<typeof signal<number>>;
    pageSize: ReturnType<typeof signal<number>>;
    totalPages: ReturnType<typeof signal<number>>;
    pageRangeEnd: ReturnType<typeof signal<number>>;
    pageNumbers: ReturnType<typeof signal<(number | '...')[]>>;
    loadIfNeeded: ReturnType<typeof vi.fn>;
    loadTablePage: ReturnType<typeof vi.fn>;
    usage: ReturnType<typeof signal<Record<string, string[]> | null>>;
    unfinishedPiUsage: ReturnType<typeof signal<Record<string, string[]> | null>>;
    loadUsage: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    activate: ReturnType<typeof vi.fn>;
    deactivate: ReturnType<typeof vi.fn>;
    getMetrics: ReturnType<typeof vi.fn>;
    goToPage: ReturnType<typeof vi.fn>;
    nextPage: ReturnType<typeof vi.fn>;
    prevPage: ReturnType<typeof vi.fn>;
    setPageSize: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockService = {
      frameworks: signal<ScoringFramework[]>([]),
      loading: signal(false),
      tableRows: signal<ScoringFramework[]>([]),
      tableLoading: signal(false),
      tableMeta: signal({ totalElements: 0, totalPages: 1, currentPage: 0 }),
      currentPage: signal(1),
      pageSize: signal(10),
      totalPages: signal(1),
      pageRangeEnd: signal(0),
      pageNumbers: signal([1]),
      loadIfNeeded: vi.fn(),
      loadTablePage: vi.fn().mockResolvedValue(undefined),
      usage: signal<Record<string, string[]> | null>(null),
      unfinishedPiUsage: signal<Record<string, string[]> | null>(null),
      loadUsage: vi.fn().mockResolvedValue(null),
      delete: vi.fn().mockResolvedValue(undefined),
      activate: vi.fn().mockResolvedValue(undefined),
      deactivate: vi.fn().mockResolvedValue(undefined),
      getMetrics: vi.fn().mockResolvedValue([
        { id: 'm-1', configId: 'c-1', name: 'PI Objectives', weight: 0.4 },
        { id: 'm-2', configId: 'c-2', name: 'Stakeholders Satisfaction', weight: 0.6 },
      ]),
      goToPage: vi.fn(),
      nextPage: vi.fn(),
      prevPage: vi.fn(),
      setPageSize: vi.fn(),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        ConfigurationsPageStore,
        { provide: ScoringFrameworksService, useValue: mockService },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    store = TestBed.inject(ConfigurationsPageStore);
  });

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  // ── Restoring from the URL ────────────────────────────────────────────────

  it('restores search, status and pagination from the URL before loading the table', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        ConfigurationsPageStore,
        { provide: ScoringFrameworksService, useValue: mockService },
        { provide: ToastService, useValue: mockToast },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParams: { search: 'Std', status: 'Active', page: '3', pageSize: '25' },
            },
          },
        },
      ],
    });
    const restored = TestBed.inject(ConfigurationsPageStore);

    expect(restored.searchQuery()).toBe('Std');
    expect(restored.selectedStatus()).toBe('Active');
    expect(mockService.pageSize()).toBe(25);
    expect(mockService.currentPage()).toBe(3);
  });

  // ── Initial state ─────────────────────────────────────────────────────────

  it('initialises searchQuery as empty string', () => {
    expect(store.searchQuery()).toBe('');
  });

  it('initialises selectedStatus as empty string', () => {
    expect(store.selectedStatus()).toBe('');
  });

  it('initialises openMenuId as null', () => {
    expect(store.openMenuId()).toBeNull();
  });

  it('initialises pendingDeleteId as null', () => {
    expect(store.pendingDeleteId()).toBeNull();
  });

  it('initialises pendingActivateId as null', () => {
    expect(store.pendingActivateId()).toBeNull();
  });

  it('initialises viewingFrameworkId as null', () => {
    expect(store.viewingFrameworkId()).toBeNull();
  });

  it('calls service.loadIfNeeded and loadTablePage on init', () => {
    expect(mockService.loadIfNeeded).toHaveBeenCalledOnce();
    expect(mockService.loadTablePage).toHaveBeenCalledOnce();
  });

  it('initialises hasFrameworks as false when the table has no rows', () => {
    expect(store.hasFrameworks()).toBe(false);
  });

  it('hasFrameworks returns true when the table has at least one row', () => {
    mockService.tableRows.set([makeFramework()]);
    expect(store.hasFrameworks()).toBe(true);
  });

  it('loading reflects the service tableLoading signal', () => {
    mockService.tableLoading.set(true);
    expect(store.loading()).toBe(true);
  });

  // ── search ────────────────────────────────────────────────────────────────

  it('search updates searchQuery', () => {
    store.search('quality');
    expect(store.searchQuery()).toBe('quality');
  });

  // ── filterByStatus ────────────────────────────────────────────────────────

  it('filterByStatus updates selectedStatus', () => {
    store.filterByStatus('Active');
    expect(store.selectedStatus()).toBe('Active');
  });

  // ── filteredFrameworks computed (client-side, over the current server page) ─

  it('filteredFrameworks returns all when query and status are empty', () => {
    mockService.tableRows.set([
      makeFramework({ id: 'fw-1', name: 'Standard', status: 'Active' }),
      makeFramework({ id: 'fw-2', name: 'Extended', status: 'Deactivated' }),
    ]);
    expect(store.filteredFrameworks().length).toBe(2);
  });

  it('filteredFrameworks filters by name search query (case-insensitive)', () => {
    const frameworks = [
      makeFramework({ id: 'fw-1', name: 'Standard', status: 'Active' }),
      makeFramework({ id: 'fw-2', name: 'Extended', status: 'Active' }),
    ];
    mockService.tableRows.set(frameworks);
    mockService.frameworks.set(frameworks);
    store.search('stand');
    expect(store.filteredFrameworks().length).toBe(1);
    expect(store.filteredFrameworks()[0].name).toBe('Standard');
  });

  it('filteredFrameworks filters by selectedStatus', () => {
    mockService.tableRows.set([
      makeFramework({ id: 'fw-1', name: 'Standard', status: 'Active' }),
      makeFramework({ id: 'fw-2', name: 'Extended', status: 'Deactivated' }),
    ]);
    store.filterByStatus('Deactivated');
    expect(store.filteredFrameworks().length).toBe(1);
    expect(store.filteredFrameworks()[0].id).toBe('fw-2');
  });

  it('filteredFrameworks combines search and status filter', () => {
    const frameworks = [
      makeFramework({ id: 'fw-1', name: 'Standard', status: 'Active' }),
      makeFramework({ id: 'fw-2', name: 'Standard Plus', status: 'Deactivated' }),
      makeFramework({ id: 'fw-3', name: 'Extended', status: 'Active' }),
    ];
    mockService.tableRows.set(frameworks);
    mockService.frameworks.set(frameworks);
    store.search('standard');
    store.filterByStatus('Active');
    expect(store.filteredFrameworks().length).toBe(1);
    expect(store.filteredFrameworks()[0].id).toBe('fw-1');
  });

  it('filteredFrameworks returns empty when no framework matches', () => {
    mockService.tableRows.set([makeFramework({ name: 'Standard' })]);
    store.search('nonexistent');
    expect(store.filteredFrameworks()).toEqual([]);
  });

  // ── Pagination (delegated to the service) ────────────────────────────────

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

  // ── toggleMenu / closeMenu ────────────────────────────────────────────────

  it('toggleMenu sets openMenuId when currently null', () => {
    store.toggleMenu('fw-1');
    expect(store.openMenuId()).toBe('fw-1');
  });

  it('toggleMenu closes the menu when the same id is toggled again', () => {
    store.toggleMenu('fw-1');
    store.toggleMenu('fw-1');
    expect(store.openMenuId()).toBeNull();
  });

  it('toggleMenu switches to a different id', () => {
    store.toggleMenu('fw-1');
    store.toggleMenu('fw-2');
    expect(store.openMenuId()).toBe('fw-2');
  });

  it('closeMenu sets openMenuId to null', () => {
    store.toggleMenu('fw-1');
    store.closeMenu();
    expect(store.openMenuId()).toBeNull();
  });

  // ── openDeleteConfirm / cancelDelete ──────────────────────────────────────

  it('openDeleteConfirm sets pendingDeleteId', () => {
    store.openDeleteConfirm('fw-1');
    expect(store.pendingDeleteId()).toBe('fw-1');
  });

  it('cancelDelete clears pendingDeleteId', () => {
    store.openDeleteConfirm('fw-1');
    store.cancelDelete();
    expect(store.pendingDeleteId()).toBeNull();
  });

  // ── confirmDelete ─────────────────────────────────────────────────────────

  it('confirmDelete calls service.delete with the pending id', async () => {
    store.openDeleteConfirm('fw-1');
    await store.confirmDelete();
    expect(mockService.delete).toHaveBeenCalledWith('fw-1');
  });

  it('confirmDelete clears pendingDeleteId before calling the service', async () => {
    store.openDeleteConfirm('fw-1');
    let idDuringCall: string | null = 'not-checked';
    mockService.delete.mockImplementation(() => {
      idDuringCall = store.pendingDeleteId();
      return Promise.resolve();
    });
    await store.confirmDelete();
    expect(idDuringCall).toBeNull();
  });

  it('confirmDelete shows no success toast when the backend refuses the delete', async () => {
    mockService.delete.mockRejectedValueOnce(new Error('in use'));
    store.openDeleteConfirm('fw-1');
    await expect(store.confirmDelete()).rejects.toThrow('in use');
    expect(mockToast.success).not.toHaveBeenCalled();
  });

  describe('frameworks that a PI uses', () => {
    it('loads which PIs use which frameworks when the page opens', () => {
      expect(mockService.loadUsage).toHaveBeenCalledOnce();
    });

    it('is in use when at least one PI uses the framework', () => {
      mockService.usage.set({ 'fw-1': ['PI-25.1', 'PI-25.2'] });

      expect(store.isFrameworkInUse('fw-1')).toBe(true);
    });

    it('is in an unfinished PI only when a PI that is not completed uses the framework', () => {
      mockService.unfinishedPiUsage.set({ 'fw-1': ['PI-25.2'] });

      expect(store.isFrameworkInUnfinishedPi('fw-1')).toBe(true);
      expect(store.isFrameworkInUnfinishedPi('fw-2')).toBe(false);
    });

    it('is not treated as in an unfinished PI while the usage is unknown, so the backend decides', () => {
      mockService.unfinishedPiUsage.set(null);

      expect(store.isFrameworkInUnfinishedPi('fw-1')).toBe(false);
    });

    it('is not in use when no PI uses the framework', () => {
      mockService.usage.set({ 'fw-1': ['PI-25.1'] });

      expect(store.isFrameworkInUse('fw-2')).toBe(false);
    });

    it('is not treated as in use while the usage is unknown, so the backend decides', () => {
      mockService.usage.set(null);

      expect(store.isFrameworkInUse('fw-1')).toBe(false);
    });

    it('confirmDelete refuses a framework in use with the same wording as the backend', async () => {
      mockService.usage.set({ 'fw-1': ['PI-25.1'] });
      store.openDeleteConfirm('fw-1');

      await store.confirmDelete();

      expect(mockService.delete).not.toHaveBeenCalled();
      expect(mockToast.success).not.toHaveBeenCalled();
      expect(mockToast.error).toHaveBeenCalledWith(
        'Cannot delete framework: PI period(s) are still assigned.',
      );
      expect(store.pendingDeleteId()).toBeNull();
    });

    it('confirmDelete deletes a framework that no PI uses', async () => {
      mockService.usage.set({ 'fw-1': ['PI-25.1'] });
      store.openDeleteConfirm('fw-2');

      await store.confirmDelete();

      expect(mockService.delete).toHaveBeenCalledWith('fw-2');
      expect(mockToast.error).not.toHaveBeenCalled();
    });
  });

  it('confirmDelete shows success toast on successful delete', async () => {
    store.openDeleteConfirm('fw-1');
    await store.confirmDelete();
    expect(mockToast.success).toHaveBeenCalledWith('Framework deleted successfully');
  });

  it('confirmDelete does nothing when pendingDeleteId is null', async () => {
    await store.confirmDelete();
    expect(mockService.delete).not.toHaveBeenCalled();
  });

  // ── openViewModal / closeViewModal ────────────────────────────────────────

  it('openViewModal sets viewingFrameworkId', () => {
    store.openViewModal('fw-1');
    expect(store.viewingFrameworkId()).toBe('fw-1');
  });

  it('closeViewModal clears viewingFrameworkId', () => {
    store.openViewModal('fw-1');
    store.closeViewModal();
    expect(store.viewingFrameworkId()).toBeNull();
  });

  // ── openActivateConfirm / cancelActivate ──────────────────────────────────

  it('openActivateConfirm sets pendingActivateId', () => {
    store.openActivateConfirm('fw-1');
    expect(store.pendingActivateId()).toBe('fw-1');
  });

  it('cancelActivate clears pendingActivateId', () => {
    store.openActivateConfirm('fw-1');
    store.cancelActivate();
    expect(store.pendingActivateId()).toBeNull();
  });

  // ── deactivate ────────────────────────────────────────────────────────────

  it('openDeactivateConfirm sets pendingDeactivateId and cancelDeactivate clears it', () => {
    store.openDeactivateConfirm('fw-1');
    expect(store.pendingDeactivateId()).toBe('fw-1');
    store.cancelDeactivate();
    expect(store.pendingDeactivateId()).toBeNull();
  });

  it('confirmDeactivate calls service.deactivate and shows a success toast', async () => {
    store.openDeactivateConfirm('fw-1');
    await store.confirmDeactivate();
    expect(mockService.deactivate).toHaveBeenCalledWith('fw-1');
    expect(mockToast.success).toHaveBeenCalledWith('Framework deactivated');
    expect(store.pendingDeactivateId()).toBeNull();
  });

  it('confirmDeactivate does nothing when nothing is pending', async () => {
    await store.confirmDeactivate();
    expect(mockService.deactivate).not.toHaveBeenCalled();
  });

  // ── confirmActivate ───────────────────────────────────────────────────────

  it('confirmActivate calls service.activate with the pending id', async () => {
    store.openActivateConfirm('fw-1');
    await store.confirmActivate();
    expect(mockService.activate).toHaveBeenCalledWith('fw-1');
  });

  it('confirmActivate clears pendingActivateId before calling the service', async () => {
    store.openActivateConfirm('fw-1');
    let idDuringCall: string | null = 'not-checked';
    mockService.activate.mockImplementation(() => {
      idDuringCall = store.pendingActivateId();
      return Promise.resolve();
    });
    await store.confirmActivate();
    expect(idDuringCall).toBeNull();
  });

  it('confirmActivate shows success toast on successful activation', async () => {
    store.openActivateConfirm('fw-1');
    await store.confirmActivate();
    expect(mockToast.success).toHaveBeenCalledWith('Framework activated');
  });

  it('confirmActivate does nothing when pendingActivateId is null', async () => {
    await store.confirmActivate();
    expect(mockService.activate).not.toHaveBeenCalled();
    expect(mockService.getMetrics).not.toHaveBeenCalled();
  });

  it('confirmActivate checks the framework metrics before activating', async () => {
    store.openActivateConfirm('fw-1');
    await store.confirmActivate();
    expect(mockService.getMetrics).toHaveBeenCalledWith('fw-1');
  });

  it('confirmActivate refuses to activate a framework whose weights do not sum to 1', async () => {
    mockService.getMetrics.mockResolvedValue([
      { id: 'm-1', configId: 'c-1', name: 'PI Objectives', weight: 0.3 },
      { id: 'm-2', configId: 'c-2', name: 'Stakeholders Satisfaction', weight: 0.4 },
    ]);
    store.openActivateConfirm('fw-1');
    await store.confirmActivate();
    expect(mockService.activate).not.toHaveBeenCalled();
    expect(mockToast.success).not.toHaveBeenCalled();
    expect(mockToast.error).toHaveBeenCalledWith(
      'Weights must sum to 1.00 to activate this framework — current total is 0.7.',
    );
  });

  it('confirmActivate refuses to activate a framework missing a mandatory metric', async () => {
    mockService.getMetrics.mockResolvedValue([
      { id: 'm-1', configId: 'c-1', name: 'PI Objectives', weight: 0.5 },
      { id: 'm-3', configId: 'c-3', name: 'Quality', weight: 0.5 },
    ]);
    store.openActivateConfirm('fw-1');
    await store.confirmActivate();
    expect(mockService.activate).not.toHaveBeenCalled();
    expect(mockToast.success).not.toHaveBeenCalled();
    expect(mockToast.error).toHaveBeenCalledWith(
      'A framework must include the mandatory metrics to be activated — missing: Stakeholders Satisfaction.',
    );
  });

  it('confirmActivate refuses to activate a framework with no metrics', async () => {
    mockService.getMetrics.mockResolvedValue([]);
    store.openActivateConfirm('fw-1');
    await store.confirmActivate();
    expect(mockService.activate).not.toHaveBeenCalled();
    expect(mockToast.error).toHaveBeenCalledWith(
      'This framework has no metrics, so it cannot be activated.',
    );
  });

  it('confirmActivate does not activate when the framework details cannot be loaded', async () => {
    mockService.getMetrics.mockRejectedValue(new Error('network'));
    store.openActivateConfirm('fw-1');
    await store.confirmActivate();
    expect(mockService.activate).not.toHaveBeenCalled();
    expect(mockToast.error).toHaveBeenCalledWith(
      'Could not verify the framework. Please try again.',
    );
  });
});
