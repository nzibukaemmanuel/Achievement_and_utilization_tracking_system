import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { GlobalMetricsService } from '@core/services/configurations/global-metrics.service';
import { ToastService } from '@core/services/toast/toast.service';
import { buildPageNumbers } from '@shared/utils/pagination.utils';
import { GlobalMetricsState } from '@core/types/store.types';

const PAGE_SIZE = 10;

export const GlobalMetricsStore = signalStore(
  withState<GlobalMetricsState>({
    searchQuery: '',
    selectedStatus: '',
    editingRowId: null,
    openMenuId: null,
    showAddModal: false,
    currentPage: 1,
  }),
  withComputed((store) => {
    const service = inject(GlobalMetricsService);

    const filteredMetrics = computed(() => {
      const query = store.searchQuery().toLowerCase().trim();
      const status = store.selectedStatus();
      return service.metrics().filter((m) => {
        const matchesSearch = !query || m.name.toLowerCase().includes(query);
        const matchesStatus = !status || status === 'all' || m.status === status;
        return matchesSearch && matchesStatus;
      });
    });

    const totalPages = computed(() => Math.max(1, Math.ceil(filteredMetrics().length / PAGE_SIZE)));

    return {
      metrics: computed(() => service.metrics()),
      loading: computed(() => service.loading()),
      filteredMetrics,
      totalPages,
      paginatedMetrics: computed(() => {
        const page = store.currentPage();
        const start = (page - 1) * PAGE_SIZE;
        return filteredMetrics().slice(start, start + PAGE_SIZE);
      }),
      pageRangeEnd: computed(() =>
        Math.min(store.currentPage() * PAGE_SIZE, filteredMetrics().length),
      ),
      pageNumbers: computed(() => buildPageNumbers(totalPages(), store.currentPage())),
    };
  }),
  withMethods((store) => {
    const service = inject(GlobalMetricsService);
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
);
