import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { SeniorityLevelService } from '@core/services/bonus-configuration/seniority-level.service';
import { BonusConfigurationActionsService } from '@core/services/bonus-configuration/bonus-configuration-actions.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { BonusConfigEntry, SeniorityLevelUpdate } from '@core/types/bonus-configuration.types';

export const BonusConfigurationStore = signalStore(
  withState({ entries: [] as BonusConfigEntry[], loading: false }),
  withMethods((store) => {
    const service = inject(SeniorityLevelService);
    const toast = inject(ToastService);
    const actions = inject(BonusConfigurationActionsService);

    return {
      async load(): Promise<void> {
        patchState(store, { loading: true });
        try {
          const entries = await service.getAll();
          patchState(store, { entries, loading: false });
        } catch {
          toast.error('Failed to load bonus configurations.');
          patchState(store, { loading: false });
        }
      },

      async saveAll(changes: readonly SeniorityLevelUpdate[]): Promise<void> {
        actions.saving.set(true);
        try {
          const updated = await Promise.all(changes.map((c) => service.updateBonusAmounts(c)));
          patchState(store, (state) => ({
            entries: state.entries.map((e) => updated.find((u) => u.id === e.id) ?? e),
          }));
          toast.success('Saved bonus configuration.');
        } catch {
          toast.error('Failed to save bonus configuration.');
        } finally {
          actions.saving.set(false);
        }
      },
    };
  }),
);
