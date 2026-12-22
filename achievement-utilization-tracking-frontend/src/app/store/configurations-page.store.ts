import { computed, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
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
import type { ScoringFramework } from '@core/types/configuration.types';
import { buildPageNumbers } from '@helpers/pagination.utils';
import { validateFrameworkForActivation } from '@helpers/framework.validators';
import { parseFrameworkListQuery } from '@helpers/framework-list-url.utils';

// The wording the backend uses when it refuses to delete a framework that is still in use.
const FRAMEWORK_IN_USE_MESSAGE = 'Cannot delete framework: PI period(s) are still assigned.';

export const ConfigurationsPageStore = signalStore(
  withState<ConfigurationsPageState>({
    searchQuery: '',
    selectedStatus: '',
    openMenuId: null,
    pendingDeleteId: null,
    pendingActivateId: null,
    pendingDeactivateId: null,
    viewingFrameworkId: null,
  }),
  withComputed((store) => {
    const service = inject(ScoringFrameworksService);

    const matchedFrameworks = computed(() => {
      const query = store.searchQuery().toLowerCase().trim();
      const status = store.selectedStatus();
      const source: readonly ScoringFramework[] = query
        ? service.frameworks()
        : service.tableRows();
      return source.filter((f) => {
        const matchesSearch = !query || f.name.toLowerCase().includes(query);
        const matchesStatus = !status || f.status === status;
        return matchesSearch && matchesStatus;
      });
    });

    const filteredFrameworks = computed(() => {
      if (!store.searchQuery().trim()) return matchedFrameworks();
      const start = (service.currentPage() - 1) * service.pageSize();
      return matchedFrameworks().slice(start, start + service.pageSize());
    });

    const isSearching = computed(() => !!store.searchQuery().trim());
    const totalElements = computed(() =>
      isSearching() ? matchedFrameworks().length : service.tableMeta().totalElements,
    );
    const totalPages = computed(() =>
      isSearching()
        ? Math.max(1, Math.ceil(totalElements() / service.pageSize()))
        : service.totalPages(),
    );

    return {
      frameworks: computed(() => service.frameworks()),
      loading: computed(() => service.tableLoading()),
      hasFrameworks: computed(() => service.tableRows().length > 0),
      filteredFrameworks,
      paginatedFrameworks: computed(() => filteredFrameworks()),
      currentPage: computed(() => service.currentPage()),
      pageSize: computed(() => service.pageSize()),
      totalPages,
      totalElements,
      pageRangeEnd: computed(() =>
        isSearching()
          ? Math.min(service.currentPage() * service.pageSize(), totalElements())
          : service.pageRangeEnd(),
      ),
      pageNumbers: computed(() =>
        isSearching()
          ? buildPageNumbers(totalPages(), service.currentPage())
          : service.pageNumbers(),
      ),
    };
  }),
  withMethods((store) => {
    const service = inject(ScoringFrameworksService);
    const toast = inject(ToastService);
    const router = inject(Router);

    /** The backend refuses to delete a framework while a PI period still uses it. */
    const isFrameworkInUse = (frameworkId: string): boolean =>
      (service.usage()?.[frameworkId]?.length ?? 0) > 0;

    /** The backend refuses to deactivate a framework while a PI that is not completed uses it. */
    const isFrameworkInUnfinishedPi = (frameworkId: string): boolean =>
      (service.unfinishedPiUsage()?.[frameworkId]?.length ?? 0) > 0;

    return {
      isFrameworkInUse,
      isFrameworkInUnfinishedPi,
      search(value: string): void {
        patchState(store, { searchQuery: value });
        service.currentPage.set(1);
      },
      filterByStatus(value: string): void {
        patchState(store, { selectedStatus: value });
        service.currentPage.set(1);
      },
      goToPage(n: number): void {
        if (store.searchQuery().trim()) {
          service.currentPage.set(n);
          return;
        }
        service.goToPage(n);
      },
      nextPage(): void {
        if (store.searchQuery().trim()) {
          const next = Math.min(service.currentPage() + 1, store.totalPages());
          if (next !== service.currentPage()) service.currentPage.set(next);
          return;
        }
        service.nextPage();
      },
      prevPage(): void {
        if (store.searchQuery().trim()) {
          const prev = Math.max(service.currentPage() - 1, 1);
          if (prev !== service.currentPage()) service.currentPage.set(prev);
          return;
        }
        service.prevPage();
      },
      setPageSize(size: number): void {
        if (store.searchQuery().trim()) {
          service.pageSize.set(size);
          service.currentPage.set(1);
          return;
        }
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
        if (isFrameworkInUse(id)) {
          toast.error(FRAMEWORK_IN_USE_MESSAGE);
          return;
        }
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
        // Only a valid framework (has metrics, weights sum to 1) can be activated. The list
        // doesn't carry metric weights, so check the framework's details first.
        try {
          const metrics = await service.getMetrics(id);
          const problem = validateFrameworkForActivation(metrics);
          if (problem) {
            toast.error(problem);
            return;
          }
        } catch {
          toast.error('Could not verify the framework. Please try again.');
          return;
        }
        await service.activate(id);
        toast.success('Framework activated');
      },
      openDeactivateConfirm(id: string): void {
        patchState(store, { pendingDeactivateId: id });
      },
      cancelDeactivate(): void {
        patchState(store, { pendingDeactivateId: null });
      },
      async confirmDeactivate(): Promise<void> {
        const id = store.pendingDeactivateId();
        patchState(store, { pendingDeactivateId: null });
        if (!id) return;
        await service.deactivate(id);
        toast.success('Framework deactivated');
      },
    };
  }),
  withHooks({
    onInit(store) {
      const service = inject(ScoringFrameworksService);
      const route = inject(ActivatedRoute, { optional: true });
      // Restore the search, status and pagination from the URL before the first page is loaded.
      const saved = parseFrameworkListQuery(route?.snapshot.queryParams ?? {});
      if (saved.search) patchState(store, { searchQuery: saved.search });
      if (saved.status) patchState(store, { selectedStatus: saved.status });
      if (saved.pageSize) service.pageSize.set(saved.pageSize);
      if (saved.page) service.currentPage.set(saved.page);
      service.loadIfNeeded();
      void service.loadTablePage();
      void service.loadUsage();
    },
  }),
);
