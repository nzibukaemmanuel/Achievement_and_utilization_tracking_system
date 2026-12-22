import { computed, inject } from '@angular/core';
import { signalStore, withComputed, withHooks, withMethods } from '@ngrx/signals';
import { SeniorityLevelService } from '@core/services/bonus-configuration/seniority-level.service';
import { BonusConfigurationActionsService } from '@core/services/bonus-configuration/bonus-configuration-actions.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { SeniorityLevelUpdate } from '@core/types/bonus-configuration.types';

export const BonusConfigurationStore = signalStore(
  withComputed(() => {
    const service = inject(SeniorityLevelService);
    return {
      entries: computed(() => service.entries()),
      loading: computed(() => service.loading()),
    };
  }),
  withMethods(() => {
    const service = inject(SeniorityLevelService);
    const toast = inject(ToastService);
    const actions = inject(BonusConfigurationActionsService);

    return {
      async load(): Promise<void> {
        await service.load();
      },

      async setBonusEligible(id: string, bonusEligible: boolean): Promise<void> {
        try {
          await service.setBonusEligible(id, bonusEligible);
          toast.success(
            bonusEligible
              ? 'Position is now bonus eligible.'
              : 'Position is no longer bonus eligible.',
          );
        } catch {
          toast.error('Could not update bonus eligibility. Please try again.');
        }
      },

      async saveAll(changes: readonly SeniorityLevelUpdate[]): Promise<void> {
        actions.saving.set(true);
        try {
          await service.saveAll(changes);
          toast.success('Saved bonus configuration.');
        } finally {
          actions.saving.set(false);
        }
      },
    };
  }),
  withHooks({
    onInit() {
      void inject(SeniorityLevelService).loadIfNeeded();
    },
  }),
);
