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
    pendingDeletePi: null,
  }),
  withComputed((store) => {
    const piService = inject(PiService);
    const frameworksService = inject(ScoringFrameworksService);

    const filteredPis = computed(() => {
      const query = store.searchQuery().toLowerCase();
      const status = store.statusFilter();
      return piService
        .piPeriods()
        .filter(
          (pi) =>
            (!query || pi.code.toLowerCase().includes(query)) && (!status || pi.status === status),
        );
    });

    const totalPages = computed(() => Math.max(1, Math.ceil(filteredPis().length / PAGE_SIZE)));

    return {
      piPeriods: computed(() => piService.piPeriods()),
      loading: computed(() => piService.loading()),
      justEndedPi: computed(() => piService.justEndedPi()),
      frameworkOptions: computed(() =>
        frameworksService.frameworks().map((f) => ({ value: f.id, label: f.name })),
      ),
      filteredPis,
      totalElements: computed(() => filteredPis().length),
      totalPages,
      paginatedPis: computed(() => {
        const page = store.currentPage();
        const start = (page - 1) * PAGE_SIZE;
        return filteredPis().slice(start, start + PAGE_SIZE);
      }),
      pageRangeEnd: computed(() => Math.min(store.currentPage() * PAGE_SIZE, filteredPis().length)),
      pageNumbers: computed(() => buildPageNumbers(totalPages(), store.currentPage())),
    };
  }),
  withMethods((store) => {
    const piService = inject(PiService);
    const dashboardService = inject(DashboardService);
    const toast = inject(ToastService);

    return {
      setSearchQuery(query: string): void {
        patchState(store, { searchQuery: query, currentPage: 1 });
      },
      async search(query: string): Promise<void> {
        patchState(store, { searchQuery: query, currentPage: 1 });
        await piService.load({ name: query, status: store.statusFilter() || undefined });
      },
      async filterByStatus(value: string): Promise<void> {
        patchState(store, { statusFilter: value, currentPage: 1 });
        await piService.load({
          status: value || undefined,
          name: store.searchQuery() || undefined,
        });
      },
      goToPage(n: number): void {
        patchState(store, { currentPage: n });
      },
      async nextPage(): Promise<void> {
        const max = store.totalPages();
        patchState(store, (s) => ({ currentPage: Math.min(s.currentPage + 1, max) }));
      },
      prevPage(): void {
        patchState(store, (s) => ({ currentPage: Math.max(s.currentPage - 1, 1) }));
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
        patchState(store, { showCreateModal: false });
        try {
          await piService.create(input);
          toast.success('PI created successfully');
        } catch {
          // Apollo errorLink handles the toast
        }
      },
      async activate(pi: Pi): Promise<void> {
        try {
          await piService.activate(pi.id);
          toast.success(`${pi.code} activated successfully.`);
          dashboardService.setActivePiCode(pi.code);
          void dashboardService.refreshSummary();
        } catch {
          // Apollo errorLink handles the toast
        }
      },
      async deactivate(pi: Pi): Promise<void> {
        try {
          await piService.deactivate(pi.id);
          toast.success(`${pi.code} deactivated successfully.`);
          dashboardService.setActivePiCode(null);
          void dashboardService.refreshSummary();
        } catch {
          // Apollo errorLink handles the toast
        }
      },
      async finalize(pi: Pi): Promise<void> {
        try {
          await piService.finalize(pi.id);
          toast.success(`${pi.code} finalized successfully.`);
        } catch {
          // Apollo errorLink handles the toast
        }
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
        try {
          await piService.delete(pi.id);
          toast.success(`${pi.code} deleted successfully.`);
        } catch {
          // Apollo errorLink handles the toast
        }
      },
    };
  }),
  withHooks({
    onInit() {
      const piService = inject(PiService);
      void piService.load();
      void piService.loadJustEndedPi();
    },
  }),
);
