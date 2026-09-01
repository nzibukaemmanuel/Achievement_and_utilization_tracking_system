import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { GlobalMetricsService } from '@core/services/configurations/global-metrics.service';
import { ToastService } from '@core/services/toast/toast.service';
import { GlobalMetricsState } from '@core/types/store.types';

export const GlobalMetricsStore = signalStore(
  withState<GlobalMetricsState>({
    searchQuery: '',
    selectedStatus: '',
    editingRowId: null,
    openMenuId: null,
    showAddModal: false,
  }),
  withComputed((store) => {
    const service = inject(GlobalMetricsService);

    const filteredMetrics = computed(() => {
      const query = store.searchQuery().toLowerCase().trim();
      const status = store.selectedStatus();
      return service.tableRows().filter((m) => {
        const matchesSearch = !query || m.name.toLowerCase().includes(query);
        const matchesStatus = !status || status === 'all' || m.status === status;
        return matchesSearch && matchesStatus;
      });
    });

    return {
      metrics: computed(() => service.metrics()),
      loading: computed(() => service.tableLoading()),
      filteredMetrics,
      paginatedMetrics: computed(() => filteredMetrics()),
      currentPage: computed(() => service.currentPage()),
      pageSize: computed(() => service.pageSize()),
      totalPages: computed(() => service.totalPages()),
      totalElements: computed(() => service.tableMeta().totalElements),
      pageRangeEnd: computed(() => service.pageRangeEnd()),
      pageNumbers: computed(() => service.pageNumbers()),
    };
  }),
  withMethods((store) => {
    const service = inject(GlobalMetricsService);
    const toast = inject(ToastService);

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
      setEditingRow(id: string | null): void {
        patchState(store, { editingRowId: id });
      },
      toggleMenu(id: string): void {
        patchState(store, (s) => ({ openMenuId: s.openMenuId === id ? null : id }));
      },
      closeMenu(): void {
        patchState(store, { openMenuId: null });
      },
      openAddModal(): void {
        patchState(store, { showAddModal: true });
      },
      closeAddModal(): void {
        patchState(store, { showAddModal: false });
      },
      updateMetricName(id: string, value: string): void {
        service.updateLocalName(id, value);
      },
      async commitMetric(): Promise<void> {
        const id = store.editingRowId();
        if (!id) return;
        const metric = store.metrics().find((m) => m.id === id);
        if (!metric) return;
        try {
          await service.update(id, metric.name);
          toast.success('Metric updated successfully');
        } catch {
          toast.error('Failed to update metric.');
        } finally {
          patchState(store, { editingRowId: null });
        }
      },
      async add(name: string): Promise<void> {
        try {
          await service.add(name);
          toast.success('Metric created successfully');
        } catch {
          toast.error('Failed to create metric.');
        } finally {
          patchState(store, { showAddModal: false });
        }
      },
      async deactivate(id: string): Promise<void> {
        try {
          await service.deactivate(id);
        } catch {
          toast.error('Failed to deactivate metric.');
        }
      },
      async activate(id: string): Promise<void> {
        try {
          await service.activate(id);
        } catch {
          toast.error('Failed to activate metric.');
        }
      },
    };
  }),
  withHooks({
    onInit() {
      void inject(GlobalMetricsService).loadTablePage();
    },
  }),
);
