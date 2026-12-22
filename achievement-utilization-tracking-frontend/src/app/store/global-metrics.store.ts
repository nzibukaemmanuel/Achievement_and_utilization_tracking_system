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
import { suggestKnownMetricName } from '@helpers/framework.validators';

export const GlobalMetricsStore = signalStore(
  withState<GlobalMetricsState>({
    editingRowId: null,
    openMenuId: null,
    showAddModal: false,
  }),
  withComputed(() => {
    const service = inject(GlobalMetricsService);

    // Search and status are now applied server-side (via loadTablePage), so tableRows
    // already reflects the correct filtered page — no client-side re-filtering needed.
    const paginatedMetrics = computed(() => service.tableRows());

    return {
      metrics: computed(() => service.metrics()),
      loading: computed(() => service.tableLoading()),
      searchQuery: computed(() => service.searchQuery()),
      selectedStatus: computed(() => service.selectedStatus()),
      filteredMetrics: paginatedMetrics,
      paginatedMetrics,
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

    const warnIfMisspelt = (name: string): void => {
      const suggestion = suggestKnownMetricName(name);
      if (suggestion) {
        toast.info(
          `"${name.trim()}" looks like "${suggestion}". Synced scores may not attach to a misspelt metric name.`,
        );
      }
    };

    return {
      search(value: string): void {
        service.search(value);
      },
      filterByStatus(value: string): void {
        service.filterByStatus(value);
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
          warnIfMisspelt(metric.name);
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
          warnIfMisspelt(name);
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
