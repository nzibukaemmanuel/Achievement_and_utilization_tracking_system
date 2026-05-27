import { computed, effect, inject, untracked } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { AvailableMetricsService } from '@core/services/configurations/available-metrics.service';
import { ToastService } from '@core/services/toast/toast.service';
import { buildPageNumbers } from '@shared/utils/pagination.utils';
import { roundWeight } from '@shared/utils/math.utils';
import type { PerformanceMetric } from '@configurations/configurations.interfaces';

const PAGE_SIZE = 6;
const DEFAULT_METRIC_WEIGHT = 0;

type ConfigurationsEditorState = {
  metrics: readonly PerformanceMetric[];
  metricsInitialized: boolean;
  hasAttemptedSave: boolean;
  offendingMetricId: string | null;
  pendingDeleteId: string | null;
  showSaveModal: boolean;
  currentPage: number;
};

export const ConfigurationsEditorStore = signalStore(
  withState<ConfigurationsEditorState>({
    metrics: [],
    metricsInitialized: false,
    hasAttemptedSave: false,
    offendingMetricId: null,
    pendingDeleteId: null,
    showSaveModal: false,
    currentPage: 1,
  }),
  withComputed((store) => {
    const availableMetricsService = inject(AvailableMetricsService);

    const totalPages = computed(() => Math.max(1, Math.ceil(store.metrics().length / PAGE_SIZE)));

    return {
      availableToAdd: computed(() => availableMetricsService.metrics()),
      totalWeight: computed(() => {
        const sum = store.metrics().reduce((acc, m) => acc + m.weight, 0);
        return roundWeight(sum);
      }),
      currentMetricIds: computed(() => new Set(store.metrics().map((m) => m.id))),
      totalPages,
      paginatedMetrics: computed(() => {
        const page = store.currentPage();
        const start = (page - 1) * PAGE_SIZE;
        return [...store.metrics()].slice(start, start + PAGE_SIZE);
      }),
      pageRangeEnd: computed(() =>
        Math.min(store.currentPage() * PAGE_SIZE, store.metrics().length),
      ),
      pageNumbers: computed(() => buildPageNumbers(totalPages(), store.currentPage())),
    };
  }),
  withMethods((store) => {
    const frameworksService = inject(ScoringFrameworksService);
    const availableMetricsService = inject(AvailableMetricsService);
    const toast = inject(ToastService);

    return {
      onMetricsApplied(ids: Set<string>): void {
        const existingById = new Map(store.metrics().map((m) => [m.id, m]));
        const next: PerformanceMetric[] = [];
        for (const available of availableMetricsService.metrics()) {
          if (!ids.has(available.id)) continue;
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
          if (total > 1) {
            let running = 0;
            let culprit: string | null = null;
            for (const metric of store.metrics()) {
              running = roundWeight(running + metric.weight);
              if (running > 1) {
                culprit = metric.id;
                break;
              }
            }
            patchState(store, { offendingMetricId: culprit });
          } else {
            patchState(store, { offendingMetricId: null });
          }
          toast.error(`Weights must sum to 1.00 — current total is ${total}.`);
          return;
        }

        patchState(store, { offendingMetricId: null, showSaveModal: true });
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
            offendingMetricId: null,
          });
          toast.success('Framework saved successfully');
        } catch {
          toast.error('Failed to save framework.');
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
    };
  }),
  withHooks((store) => {
    const availableMetricsService = inject(AvailableMetricsService);

    return {
      onInit() {
        effect(() => {
          const available = availableMetricsService.metrics();
          if (available.length > 0 && !store.metricsInitialized()) {
            untracked(() => {
              patchState(store, {
                metricsInitialized: true,
                metrics: available.map((m) => ({ ...m, weight: DEFAULT_METRIC_WEIGHT })),
                currentPage: 1,
              });
            });
          }
        });
      },
    };
  }),
);
