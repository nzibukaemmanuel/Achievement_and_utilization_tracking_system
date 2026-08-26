import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ToastService } from '@core/services/toast/toast.service';
import { ConfigurationsPageState } from '@core/types/store.types';

export const ConfigurationsPageStore = signalStore(
  withState<ConfigurationsPageState>({
    searchQuery: '',
    selectedStatus: '',
    openMenuId: null,
    pendingDeleteId: null,
    pendingActivateId: null,
    viewingFrameworkId: null,
  }),
  withComputed((store) => {
    const service = inject(ScoringFrameworksService);

    const filteredFrameworks = computed(() => {
      const query = store.searchQuery().toLowerCase().trim();
      const status = store.selectedStatus();
      return service.tableRows().filter((f) => {
        const matchesSearch = !query || f.name.toLowerCase().includes(query);
        const matchesStatus = !status || f.status === status;
        return matchesSearch && matchesStatus;
      });
    });

    return {
      frameworks: computed(() => service.frameworks()),
      loading: computed(() => service.tableLoading()),
      hasFrameworks: computed(() => service.tableRows().length > 0),
      filteredFrameworks,
      paginatedFrameworks: computed(() => filteredFrameworks()),
      currentPage: computed(() => service.currentPage()),
      pageSize: computed(() => service.pageSize()),
      totalPages: computed(() => service.totalPages()),
      totalElements: computed(() => service.tableMeta().totalElements),
      pageRangeEnd: computed(() => service.pageRangeEnd()),
      pageNumbers: computed(() => service.pageNumbers()),
    };
  }),
  withMethods((store) => {
    const service = inject(ScoringFrameworksService);
    const toast = inject(ToastService);
    const router = inject(Router);

    return {
      search(value: string): void {
        patchState(store, { searchQuery: value });
      },
      filterByStatus(value: string): void {
        patchState(store, { selectedStatus: value });
      },
      goToPage(n: number): void {
        service.goToPage(n);
      },
      nextPage(): void {
        service.nextPage();
      },
      prevPage(): void {
        service.prevPage();
      },
      setPageSize(size: number): void {
        service.setPageSize(size);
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
        await service.delete(id);
        toast.success('Framework deleted successfully');
      },
      navigateToDuplicate(id: string): void {
        void router.navigate(['/configurations/scoring-frameworks/create-new-framework'], {
          queryParams: { duplicateFrom: id },
        });
      },
      openViewModal(id: string): void {
        patchState(store, { viewingFrameworkId: id });
      },
      closeViewModal(): void {
        patchState(store, { viewingFrameworkId: null });
      },
      openActivateConfirm(id: string): void {
        patchState(store, { pendingActivateId: id });
      },
      cancelActivate(): void {
        patchState(store, { pendingActivateId: null });
      },
      async confirmActivate(): Promise<void> {
        const id = store.pendingActivateId();
        patchState(store, { pendingActivateId: null });
        if (!id) return;
        await service.activate(id);
        toast.success('Framework activated');
      },
    };
  }),
  withHooks({
    onInit() {
      const service = inject(ScoringFrameworksService);
      service.loadIfNeeded();
      void service.loadTablePage();
    },
  }),
);
