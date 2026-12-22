import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState,
  withHooks,
} from '@ngrx/signals';
import { PiService } from '@core/services/pi/pi.service';
import { DashboardService } from '@core/services/dashboard/dashboard.service';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ToastService } from '@core/services/toast/toast.service';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import type { Pi, CreatePiInput } from '@core/types/pi.types';
import { PiState } from '@core/types/store.types';

export const PiStore = signalStore(
  withState<PiState>({
    searchQuery: '',
    statusFilter: '',
    showCreateModal: false,
    openMenuId: null,
    currentPage: 1,
    pageSize: PAGE_SIZE,
    pendingDeletePi: null,
    pendingFinalizePi: null,
  }),
  withComputed((store) => {
    const piService = inject(PiService);
    const frameworksService = inject(ScoringFrameworksService);

    const totalPages = computed(() => Math.max(1, piService.tableMeta().totalPages));

    return {
      piPeriods: computed(() => piService.piPeriods()),
      loading: computed(() => piService.tableLoading()),
      justEndedPi: computed(() => piService.justEndedPi()),
      frameworkOptions: computed(() =>
        frameworksService
          .frameworks()
          .filter((f) => f.status === 'Active')
          .map((f) => ({ value: f.id, label: f.name })),
      ),
      allFrameworkOptions: computed(() =>
        frameworksService.frameworks().map((f) => ({ value: f.id, label: f.name })),
      ),
      tableRows: computed(() => piService.tableRows()),
      totalElements: computed(() => piService.tableMeta().totalElements),
      totalPages,
      pageRangeEnd: computed(() =>
        Math.min(store.currentPage() * store.pageSize(), piService.tableMeta().totalElements),
      ),
      pageNumbers: computed(() => buildPageNumbers(totalPages(), store.currentPage())),
    };
  }),
  withMethods((store) => {
    const piService = inject(PiService);
    const dashboardService = inject(DashboardService);
    const toast = inject(ToastService);

    function loadTable(): Promise<void> {
      return piService.loadTablePage({
        page: store.currentPage(),
        pageSize: store.pageSize(),
        name: store.searchQuery() || undefined,
        status: store.statusFilter() || undefined,
      });
    }

    return {
      async search(query: string): Promise<void> {
        patchState(store, { searchQuery: query, currentPage: 1 });
        await loadTable();
      },
      async filterByStatus(value: string): Promise<void> {
        patchState(store, { statusFilter: value, currentPage: 1 });
        await loadTable();
      },
      async setPageSize(size: number): Promise<void> {
        patchState(store, { pageSize: size, currentPage: 1 });
        await loadTable();
      },
      async goToPage(n: number): Promise<void> {
        patchState(store, { currentPage: n });
        await loadTable();
      },
      async nextPage(): Promise<void> {
        const next = Math.min(store.currentPage() + 1, store.totalPages());
        if (next === store.currentPage()) return;
        patchState(store, { currentPage: next });
        await loadTable();
      },
      async prevPage(): Promise<void> {
        const prev = Math.max(store.currentPage() - 1, 1);
        if (prev === store.currentPage()) return;
        patchState(store, { currentPage: prev });
        await loadTable();
      },
      openCreateModal(): void {
        patchState(store, { showCreateModal: true });
      },
      closeCreateModal(): void {
        patchState(store, { showCreateModal: false });
      },
      toggleMenu(id: string): void {
        patchState(store, (s) => ({ openMenuId: s.openMenuId === id ? null : id }));
      },
      closeMenu(): void {
        patchState(store, { openMenuId: null });
      },
      async createPi(input: CreatePiInput): Promise<void> {
        await piService.create(input);
        toast.success('PI created successfully');
        await loadTable();
      },
      async updatePi(id: string, input: CreatePiInput): Promise<void> {
        await piService.update(id, input);
        toast.success('PI updated successfully');
        await loadTable();
      },
      getById(id: string): Promise<Pi> {
        return piService.getById(id);
      },
      async activate(pi: Pi): Promise<void> {
        await piService.activate(pi.id);
        toast.success(`${pi.code} activated successfully.`);
        dashboardService.setActivePi({ id: pi.id, code: pi.code });
        void dashboardService.refreshSummary();
        await loadTable();
      },
      async deactivate(pi: Pi): Promise<void> {
        await piService.deactivate(pi.id);
        toast.success(`${pi.code} deactivated successfully.`);
        dashboardService.setActivePi(null);
        void dashboardService.refreshSummary();
        await loadTable();
      },
      openFinalizeConfirm(pi: Pi): void {
        patchState(store, { pendingFinalizePi: pi });
      },
      cancelFinalizeConfirm(): void {
        patchState(store, { pendingFinalizePi: null });
      },
      async confirmFinalize(): Promise<void> {
        const pi = store.pendingFinalizePi();
        patchState(store, { pendingFinalizePi: null });
        if (!pi) return;
        await piService.finalize(pi.id);
        toast.success(`${pi.code} finalized successfully.`);
        await loadTable();
      },
      openDeleteConfirm(pi: Pi): void {
        patchState(store, { pendingDeletePi: pi });
      },
      cancelDelete(): void {
        patchState(store, { pendingDeletePi: null });
      },
      async confirmDelete(): Promise<void> {
        const pi = store.pendingDeletePi();
        patchState(store, { pendingDeletePi: null });
        if (!pi) return;
        await piService.delete(pi.id);
        toast.success(`${pi.code} deleted successfully.`);
        await loadTable();
      },
      loadTable,
    };
  }),
  withHooks({
    onInit(store) {
      const piService = inject(PiService);
      piService.loadIfNeeded();
      void piService.loadJustEndedPi();
      void store.loadTable();
    },
  }),
);
