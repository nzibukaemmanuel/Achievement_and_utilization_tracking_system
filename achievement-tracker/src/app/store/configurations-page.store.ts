import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ToastService } from '@core/services/toast/toast.service';
import { buildPageNumbers } from '@shared/utils/pagination.utils';
import type { ScoringFramework } from '@configurations/types/scoring-framework.types';

const PAGE_SIZE = 6;

type ConfigurationsPageState = {
  searchQuery: string;
  selectedStatus: string;
  openMenuId: string | null;
  pendingDeleteId: string | null;
  viewingFramework: ScoringFramework | null;
  currentPage: number;
};

export const ConfigurationsPageStore = signalStore(
  withState<ConfigurationsPageState>({
    searchQuery: '',
    selectedStatus: '',
    openMenuId: null,
    pendingDeleteId: null,
    viewingFramework: null,
    currentPage: 1,
  }),
  withComputed((store) => {
    const service = inject(ScoringFrameworksService);

    const filteredFrameworks = computed(() => {
      const query = store.searchQuery().toLowerCase().trim();
      const status = store.selectedStatus();
      return service.frameworks().filter((f) => {
        const matchesSearch = !query || f.name.toLowerCase().includes(query);
        const matchesStatus = !status || f.status === status;
        return matchesSearch && matchesStatus;
      });
    });

    const totalPages = computed(() =>
      Math.max(1, Math.ceil(filteredFrameworks().length / PAGE_SIZE)),
    );

    return {
      frameworks: computed(() => service.frameworks()),
      loading: computed(() => service.loading()),
      hasFrameworks: computed(() => service.frameworks().length > 0),
      filteredFrameworks,
      totalPages,
      paginatedFrameworks: computed(() => {
        const page = store.currentPage();
        const start = (page - 1) * PAGE_SIZE;
        return filteredFrameworks().slice(start, start + PAGE_SIZE);
      }),
      pageRangeEnd: computed(() =>
        Math.min(store.currentPage() * PAGE_SIZE, filteredFrameworks().length),
      ),
      pageNumbers: computed(() => buildPageNumbers(totalPages(), store.currentPage())),
    };
  }),
  withMethods((store) => {
    const service = inject(ScoringFrameworksService);
    const toast = inject(ToastService);

    return {
      search(value: string): void {
        patchState(store, { searchQuery: value, currentPage: 1 });
      },
      filterByStatus(value: string): void {
        patchState(store, { selectedStatus: value, currentPage: 1 });
      },
      goToPage(n: number): void {
        patchState(store, { currentPage: n });
      },
      nextPage(): void {
        const max = store.totalPages();
        patchState(store, (s) => ({ currentPage: Math.min(s.currentPage + 1, max) }));
      },
      prevPage(): void {
        patchState(store, (s) => ({ currentPage: Math.max(s.currentPage - 1, 1) }));
      },
      toggleMenu(id: string): void {
        patchState(store, (s) => ({ openMenuId: s.openMenuId === id ? null : id }));
      },
      closeMenu(): void {
        patchState(store, { openMenuId: null });
      },
      openDeleteConfirm(id: string): void {
        patchState(store, { pendingDeleteId: id });
      },
      cancelDelete(): void {
        patchState(store, { pendingDeleteId: null });
      },
      async confirmDelete(): Promise<void> {
        const id = store.pendingDeleteId();
        patchState(store, { pendingDeleteId: null });
        if (!id) return;
        try {
          await service.delete(id);
          toast.success('Framework deleted successfully');
        } catch {
          toast.error('Failed to delete framework.');
        }
      },
      openViewModal(framework: ScoringFramework): void {
        patchState(store, { viewingFramework: framework });
      },
      closeViewModal(): void {
        patchState(store, { viewingFramework: null });
      },
      async activate(id: string): Promise<void> {
        try {
          await service.activate(id);
          toast.success('Framework activated');
        } catch {
          toast.error('Failed to activate framework.');
        }
      },
      async deactivate(id: string): Promise<void> {
        try {
          await service.deactivate(id);
          toast.success('Framework deactivated');
        } catch {
          toast.error('Failed to deactivate framework.');
        }
      },
    };
  }),
);
