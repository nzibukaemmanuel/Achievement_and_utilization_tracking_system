import { computed, effect, inject } from '@angular/core';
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
import { GlobalMetricsService } from '@core/services/configurations/global-metrics.service';
import { ToastService } from '@core/services/toast/toast.service';
import { buildPageNumbers } from '@helpers/pagination.utils';
import { roundWeight } from '@helpers/math.utils';
import type { GlobalMetric, PerformanceMetric } from '@core/types/configuration.types';
import { ConfigurationsEditorState } from '@core/types/store.types';

const PAGE_SIZE = 10;
const DEFAULT_METRIC_WEIGHT = 0;

function withMissingRequiredMetrics(
  metrics: readonly PerformanceMetric[],
  required: readonly GlobalMetric[],
): readonly PerformanceMetric[] {
  const existingIds = new Set(metrics.map((m) => m.id));
  const missing = required
    .filter((m) => !existingIds.has(m.id))
    .map((m) => ({ ...m, weight: DEFAULT_METRIC_WEIGHT }));
  return missing.length === 0 ? metrics : [...missing, ...metrics];
}

export const ConfigurationsEditorStore = signalStore(
  withState<ConfigurationsEditorState>({
    metrics: [],
    hasAttemptedSave: false,
    pendingDeleteId: null,
    showSaveModal: false,
    currentPage: 1,
    pageSize: PAGE_SIZE,
    loadingDuplicate: false,
  }),
  withComputed((store) => {
    const globalMetricsService = inject(GlobalMetricsService);

    const totalPages = computed(() =>
      Math.max(1, Math.ceil(store.metrics().length / store.pageSize())),
    );

    const totalWeight = computed(() => {
      const sum = store.metrics().reduce((acc, m) => acc + m.weight, 0);
      return roundWeight(sum);
    });

    const requiredMetrics = globalMetricsService.requiredMetrics;

    return {
      availableToAdd: computed(() => {
        const requiredIds = new Set(requiredMetrics().map((m) => m.id));
        return globalMetricsService
          .activeMetrics()
          .map((m) => ({ ...m, disabled: requiredIds.has(m.id) }));
      }),
      requiredMetrics,
      totalWeight,
      weightExceedsLimit: computed(() => totalWeight() > 1),
      currentMetricIds: computed(() => new Set(store.metrics().map((m) => m.id))),
      totalPages,
      paginatedMetrics: computed(() => {
        const page = store.currentPage();
        const size = store.pageSize();
        const start = (page - 1) * size;
        return [...store.metrics()].slice(start, start + size);
      }),
      pageRangeEnd: computed(() =>
        Math.min(store.currentPage() * store.pageSize(), store.metrics().length),
      ),
      pageNumbers: computed(() => buildPageNumbers(totalPages(), store.currentPage())),
    };
  }),
  withMethods((store) => {
    const frameworksService = inject(ScoringFrameworksService);
    const globalMetricsService = inject(GlobalMetricsService);
    const toast = inject(ToastService);
    const router = inject(Router);

    return {
      onMetricsApplied(ids: Set<string>): void {
        const effectiveIds = new Set(ids);
        for (const required of store.requiredMetrics()) effectiveIds.add(required.id);

        const existingById = new Map(store.metrics().map((m) => [m.id, m]));
        const next: PerformanceMetric[] = [];
        for (const available of globalMetricsService.activeMetrics()) {
          if (!effectiveIds.has(available.id)) continue;
          next.push(
            existingById.get(available.id) ?? { ...available, weight: DEFAULT_METRIC_WEIGHT },
          );
        }
        patchState(store, { metrics: next, currentPage: 1 });
      },
      openDeleteConfirm(id: string): void {
        patchState(store, { pendingDeleteId: id });
      },
      cancelDelete(): void {
        patchState(store, { pendingDeleteId: null });
      },
      confirmDelete(): void {
        const id = store.pendingDeleteId();
        if (id) {
          patchState(store, (s) => ({
            metrics: s.metrics.filter((m) => m.id !== id),
            pendingDeleteId: null,
            currentPage: 1,
          }));
          toast.success('Metric removed from framework');
        } else {
          patchState(store, { pendingDeleteId: null });
        }
      },
      onWeightChange(id: string, event: Event): void {
        const target = event.target as HTMLInputElement;
        const parsed = Number(target.value);
        const weight = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
        if (weight === 0) return;
        patchState(store, (s) => ({
          metrics: s.metrics.map((m) => (m.id === id ? { ...m, weight } : m)),
        }));
      },
      saveConfiguration(): void {
        patchState(store, { hasAttemptedSave: true });

        if (store.metrics().length === 0) {
          toast.error('Add at least one metric before saving.');
          return;
        }

        const total = store.totalWeight();

        if (total !== 1) {
          toast.error(`Weights must sum to 1.00 — current total is ${total}.`);
          return;
        }

        patchState(store, { showSaveModal: true });
      },
      closeSaveModal(): void {
        patchState(store, { showSaveModal: false });
      },
      async onSaveConfirmed(name: string): Promise<void> {
        const weights: Record<string, number> = {};
        for (const metric of store.metrics()) {
          weights[metric.id] = metric.weight;
        }
        try {
          await frameworksService.add(name, weights);
          patchState(store, {
            showSaveModal: false,
            hasAttemptedSave: false,
          });
          toast.success('Framework saved successfully');
          await new Promise((resolve) => setTimeout(resolve, 1500));
          await router.navigate(['/configurations']).catch(() => {});
        } catch {
          toast.error('Failed to save framework.');
        }
      },
      async loadForDuplicate(id: string): Promise<void> {
        patchState(store, { loadingDuplicate: true });
        try {
          const framework = await frameworksService.getById(id);
          const metrics = framework.metrics.map((m) => ({
            id: m.id,
            name: m.name,
            weight: m.weight,
          }));
          patchState(store, { metrics, currentPage: 1 });
        } catch {
          toast.error('Failed to load framework for duplication.');
        } finally {
          patchState(store, { loadingDuplicate: false });
        }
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
      setPageSize(size: number): void {
        patchState(store, { pageSize: size, currentPage: 1 });
      },
    };
  }),
  withHooks((store) => ({
    onInit(): void {
      // GlobalMetricsService is a root-scoped singleton that only fetches once on first
      // injection, so re-entering this page via router navigation would otherwise show a
      // stale snapshot. This store is page-scoped and re-created on every visit, so use
      // that to force a fresh fetch each time the page is entered.
      inject(GlobalMetricsService).load();

      effect(() => {
        const required = store.requiredMetrics();
        const metrics = store.metrics();
        const merged = withMissingRequiredMetrics(metrics, required);
        if (merged !== metrics) patchState(store, { metrics: merged });
      });
    },
  })),
);
