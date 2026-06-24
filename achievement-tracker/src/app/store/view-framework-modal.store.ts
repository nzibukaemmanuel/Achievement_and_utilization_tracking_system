import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ToastService } from '@core/services/toast/toast.service';
import { roundWeight } from '@helpers/math.utils';
import { ViewFrameworkModalState } from '@core/types/store.types';

export const ViewFrameworkModalStore = signalStore(
  withState<ViewFrameworkModalState>({
    frameworkId: '',
    loading: true,
    saving: false,
    isEditing: false,
    isAdminOrDeliveryCoach: false,
    frameworkName: '',
    usage: '',
    metricRows: [],
    piCodes: [],
    editName: '',
    editMetrics: [],
  }),
  withComputed((store) => ({
    canEdit: computed(() => store.isAdminOrDeliveryCoach() && store.piCodes().length === 0),
    totalWeight: computed(() =>
      roundWeight(store.metricRows().reduce((acc, r) => acc + r.weight, 0)),
    ),
    editTotalWeight: computed(() =>
      roundWeight(store.editMetrics().reduce((acc, r) => acc + r.weight, 0)),
    ),
  })),
  withMethods((store) => {
    const service = inject(ScoringFrameworksService);
    const toast = inject(ToastService);

    return {
      async load(frameworkId: string, isAdminOrDeliveryCoach: boolean): Promise<void> {
        patchState(store, { loading: true, frameworkId, isAdminOrDeliveryCoach });
        try {
          const framework = await service.getById(frameworkId);
          patchState(store, {
            frameworkName: framework.name,
            piCodes: framework.piCodes,
            usage: framework.piCodes.join(', ') || 'None',
            metricRows: framework.metrics,
          });
        } finally {
          patchState(store, { loading: false });
        }
      },
      startEdit(): void {
        patchState(store, {
          editName: store.frameworkName(),
          editMetrics: store.metricRows().map((r) => ({ ...r })),
          isEditing: true,
        });
      },
      cancelEdit(): void {
        patchState(store, { isEditing: false });
      },
      setEditName(name: string): void {
        patchState(store, { editName: name });
      },
      onEditWeightChange(id: string, event: Event): void {
        const target = event.target as HTMLInputElement;
        const parsed = Number(target.value);
        const weight = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
        patchState(store, (s) => ({
          editMetrics: s.editMetrics.map((m) => (m.id === id ? { ...m, weight } : m)),
        }));
      },
      async saveEdit(): Promise<void> {
        const name = store.editName().trim();
        if (!name) {
          toast.error('Framework name is required.');
          return;
        }
        const total = store.editTotalWeight();
        if (total !== 1) {
          toast.error(`Weights must sum to 1.00 — current total is ${total}.`);
          return;
        }
        patchState(store, { saving: true });
        try {
          const metrics = store
            .editMetrics()
            .map((m) => ({ metricId: m.configId, weight: m.weight }));
          await service.update(store.frameworkId(), name, metrics);
          patchState(store, {
            frameworkName: name,
            metricRows: store.editMetrics(),
            isEditing: false,
          });
          toast.success('Framework updated successfully.');
        } catch {
          // Apollo errorLink handles the toast
        } finally {
          patchState(store, { saving: false });
        }
      },
    };
  }),
);
