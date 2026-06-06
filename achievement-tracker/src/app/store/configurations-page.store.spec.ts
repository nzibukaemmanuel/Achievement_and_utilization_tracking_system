import { TestBed } from '@angular/core/testing';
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
    delete: ReturnType<typeof vi.fn>;
    activate: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockService = {
      frameworks: signal<ScoringFramework[]>([]),
      loading: signal(false),
      delete: vi.fn().mockResolvedValue(undefined),
      activate: vi.fn().mockResolvedValue(undefined),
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

  it('initialises currentPage as 1', () => {
    expect(store.currentPage()).toBe(1);
  });

  it('initialises hasFrameworks as false when service has no data', () => {
    expect(store.hasFrameworks()).toBe(false);
  });

  it('hasFrameworks returns true when service has at least one framework', () => {
    mockService.frameworks.set([makeFramework()]);
    expect(store.hasFrameworks()).toBe(true);
  });

  it('loading reflects the service loading signal', () => {
    mockService.loading.set(true);
    expect(store.loading()).toBe(true);
  });

  // ── search ────────────────────────────────────────────────────────────────

  it('search updates searchQuery', () => {
    store.search('quality');
    expect(store.searchQuery()).toBe('quality');
  });

  it('search resets currentPage to 1', () => {
    store.goToPage(3);
    store.search('quality');
    expect(store.currentPage()).toBe(1);
  });

  // ── filterByStatus ────────────────────────────────────────────────────────

  it('filterByStatus updates selectedStatus', () => {
    store.filterByStatus('Active');
    expect(store.selectedStatus()).toBe('Active');
  });

  it('filterByStatus resets currentPage to 1', () => {
    store.goToPage(2);
    store.filterByStatus('Active');
    expect(store.currentPage()).toBe(1);
  });

  // ── filteredFrameworks computed ───────────────────────────────────────────

  it('filteredFrameworks returns all when query and status are empty', () => {
    mockService.frameworks.set([
      makeFramework({ id: 'fw-1', name: 'Standard', status: 'Active' }),
      makeFramework({ id: 'fw-2', name: 'Extended', status: 'Deactivated' }),
    ]);
    expect(store.filteredFrameworks().length).toBe(2);
  });

  it('filteredFrameworks filters by name search query (case-insensitive)', () => {
    mockService.frameworks.set([
      makeFramework({ id: 'fw-1', name: 'Standard', status: 'Active' }),
      makeFramework({ id: 'fw-2', name: 'Extended', status: 'Active' }),
    ]);
    store.search('stand');
    expect(store.filteredFrameworks().length).toBe(1);
    expect(store.filteredFrameworks()[0].name).toBe('Standard');
  });

  it('filteredFrameworks filters by selectedStatus', () => {
    mockService.frameworks.set([
      makeFramework({ id: 'fw-1', name: 'Standard', status: 'Active' }),
      makeFramework({ id: 'fw-2', name: 'Extended', status: 'Deactivated' }),
    ]);
    store.filterByStatus('Deactivated');
    expect(store.filteredFrameworks().length).toBe(1);
    expect(store.filteredFrameworks()[0].id).toBe('fw-2');
  });

  it('filteredFrameworks combines search and status filter', () => {
    mockService.frameworks.set([
      makeFramework({ id: 'fw-1', name: 'Standard', status: 'Active' }),
      makeFramework({ id: 'fw-2', name: 'Standard Plus', status: 'Deactivated' }),
      makeFramework({ id: 'fw-3', name: 'Extended', status: 'Active' }),
    ]);
    store.search('standard');
    store.filterByStatus('Active');
    expect(store.filteredFrameworks().length).toBe(1);
    expect(store.filteredFrameworks()[0].id).toBe('fw-1');
  });

  it('filteredFrameworks returns empty when no framework matches', () => {
    mockService.frameworks.set([makeFramework({ name: 'Standard' })]);
    store.search('nonexistent');
    expect(store.filteredFrameworks()).toEqual([]);
  });

  // ── Pagination ────────────────────────────────────────────────────────────

  it('goToPage sets currentPage', () => {
    store.goToPage(4);
    expect(store.currentPage()).toBe(4);
  });

  it('nextPage increments currentPage', () => {
    const manyFrameworks = Array.from({ length: 11 }, (_, i) =>
      makeFramework({ id: `fw-${i + 1}`, name: `Framework ${i + 1}` }),
    );
    mockService.frameworks.set(manyFrameworks);
    store.nextPage();
    expect(store.currentPage()).toBe(2);
  });

  it('nextPage does not exceed totalPages', () => {
    // no frameworks → totalPages = 1
    store.nextPage();
    expect(store.currentPage()).toBe(1);
  });

  it('prevPage decrements currentPage', () => {
    const manyFrameworks = Array.from({ length: 11 }, (_, i) =>
      makeFramework({ id: `fw-${i + 1}`, name: `Framework ${i + 1}` }),
    );
    mockService.frameworks.set(manyFrameworks);
    store.goToPage(2);
    store.prevPage();
    expect(store.currentPage()).toBe(1);
  });

  it('prevPage does not go below 1', () => {
    store.prevPage();
    expect(store.currentPage()).toBe(1);
  });

  it('paginatedFrameworks returns up to 10 items per page', () => {
    const manyFrameworks = Array.from({ length: 15 }, (_, i) =>
      makeFramework({ id: `fw-${i + 1}`, name: `Framework ${i + 1}` }),
    );
    mockService.frameworks.set(manyFrameworks);
    expect(store.paginatedFrameworks().length).toBe(10);
  });

  it('paginatedFrameworks returns remaining items on the last page', () => {
    const manyFrameworks = Array.from({ length: 15 }, (_, i) =>
      makeFramework({ id: `fw-${i + 1}`, name: `Framework ${i + 1}` }),
    );
    mockService.frameworks.set(manyFrameworks);
    store.goToPage(2);
    expect(store.paginatedFrameworks().length).toBe(5);
  });

  it('totalPages is 2 for 11 frameworks', () => {
    const manyFrameworks = Array.from({ length: 11 }, (_, i) =>
      makeFramework({ id: `fw-${i + 1}`, name: `Framework ${i + 1}` }),
    );
    mockService.frameworks.set(manyFrameworks);
    expect(store.totalPages()).toBe(2);
  });

  it('totalPages is 1 when frameworks list is empty', () => {
    expect(store.totalPages()).toBe(1);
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

  it('confirmDelete shows success toast on successful delete', async () => {
    store.openDeleteConfirm('fw-1');
    await store.confirmDelete();
    expect(mockToast.success).toHaveBeenCalledWith('Framework deleted successfully');
  });

  it('confirmDelete shows error toast when service throws', async () => {
    mockService.delete.mockRejectedValue(new Error('network error'));
    store.openDeleteConfirm('fw-1');
    await store.confirmDelete();
    expect(mockToast.error).toHaveBeenCalledWith('Failed to delete framework.');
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

  it('confirmActivate shows error toast when service throws', async () => {
    mockService.activate.mockRejectedValue(new Error('activation failed'));
    store.openActivateConfirm('fw-1');
    await store.confirmActivate();
    expect(mockToast.error).toHaveBeenCalledWith('Failed to activate framework.');
  });

  it('confirmActivate does nothing when pendingActivateId is null', async () => {
    await store.confirmActivate();
    expect(mockService.activate).not.toHaveBeenCalled();
  });
});
