import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { ObjectiveScoreRow } from '@core/types/project.types';
import type { PiObjectiveScoresState } from '@core/types/store.types';
import { createObjectiveScoreRow } from '@core/data/project.data';

export const PiObjectiveScoresStore = signalStore(
  withState<PiObjectiveScoresState>({
    piId: '',
    projectId: null,
    piCode: '',
    rows: [],
    loading: false,
    saving: false,
    pendingDeleteRowId: null,
  }),
  withComputed((store) => ({
    breadcrumbItems: computed(() => [
      { label: 'Program Increments', routerLink: '/pi' },
      { label: store.piCode() || store.piId(), routerLink: `/pi/${store.piId()}` },
      { label: 'PI Objective Scores' },
    ]),
  })),
  withMethods((store) => {
    const piService = inject(PiService);
    const toast = inject(ToastService);
    const router = inject(Router);
    let nextRowId = 1;

    const normalizePercent = (raw: string): string => {
      const trimmed = raw.trim();
      if (trimmed === '') return '';
      const numeric = Number(trimmed.replace('%', ''));
      if (Number.isNaN(numeric)) return trimmed;
      return `${Math.min(100, Math.max(0, numeric))}%`;
    };

    const loadObjectives = async (): Promise<void> => {
      const projectId = store.projectId();
      const piId = store.piId();
      if (!projectId || !piId) {
        patchState(store, { rows: [createObjectiveScoreRow(`row-${nextRowId++}`, true)] });
        return;
      }
      patchState(store, { loading: true });
      try {
        const objectives = await piService.getProjectPiObjectives(projectId, piId);
        patchState(store, {
          loading: false,
          rows:
            objectives.length > 0
              ? objectives.map((obj, index) => ({
                  id: `row-${nextRowId++}`,
                  isDefault: index === 0,
                  existingId: obj.id,
                  objective: obj.objective,
                  objectiveScore: `${obj.achievementScore}%`,
                  businessValue: String(obj.businessValue),
                }))
              : [createObjectiveScoreRow(`row-${nextRowId++}`, true)],
        });
      } catch {
        patchState(store, {
          loading: false,
          rows: [createObjectiveScoreRow(`row-${nextRowId++}`, true)],
        });
      }
    };

    return {
      async init(piId: string, projectId: string | null): Promise<void> {
        patchState(store, { piId, projectId });
        if (piId) {
          piService
            .getById(piId)
            .then((pi) => patchState(store, { piCode: pi.code }))
            .catch(() => {});
        }
        await loadObjectives();
      },

      addRow(): void {
        patchState(store, (s) => ({
          rows: [...s.rows, createObjectiveScoreRow(`row-${nextRowId++}`)],
        }));
      },

      requestDeleteRow(rowId: string): void {
        const row = store.rows().find((r) => r.id === rowId);
        if (row?.isDefault) return;
        patchState(store, { pendingDeleteRowId: rowId });
      },

      async confirmDeleteRow(): Promise<void> {
        const rowId = store.pendingDeleteRowId();
        if (!rowId) return;

        const row = store.rows().find((r) => r.id === rowId);
        if (!row || row.isDefault) {
          patchState(store, { pendingDeleteRowId: null });
          return;
        }
        if (row?.existingId) {
          try {
            await piService.deletePiObjectiveScore(row.existingId);
          } catch {
            patchState(store, { pendingDeleteRowId: null });
            return;
          }
        }

        patchState(store, (s) => ({
          rows: s.rows.filter((r) => r.id !== rowId),
          pendingDeleteRowId: null,
        }));
        toast.success('Row deleted successfully.');
      },

      cancelDeleteRow(): void {
        patchState(store, { pendingDeleteRowId: null });
      },

      updateRow(
        rowId: string,
        field: keyof Pick<ObjectiveScoreRow, 'objective' | 'objectiveScore' | 'businessValue'>,
        value: string,
      ): void {
        patchState(store, (s) => ({
          rows: s.rows.map((row) =>
            row.id === rowId
              ? { ...row, [field]: field === 'objectiveScore' ? normalizePercent(value) : value }
              : row,
          ),
        }));
      },

      async save(): Promise<void> {
        const projectId = store.projectId();
        const piId = store.piId();
        if (!projectId) {
          toast.error('No project selected.');
          return;
        }

        const objectives = store.rows().map((row) => {
          const businessValue = Number(row.businessValue);
          const achievementScore = Number(row.objectiveScore.replace('%', ''));
          return {
            objective: row.objective,
            businessValue: Number.isNaN(businessValue) ? 0 : businessValue,
            achievementScore: Number.isNaN(achievementScore) ? 0 : achievementScore,
          };
        });

        patchState(store, { saving: true });
        try {
          await piService.submitProjectPiObjectiveScores(projectId, piId, objectives);
          toast.success('Objective scores saved successfully.');
          void router.navigate(['/pi', piId]);
        } catch {
          // Apollo errorLink handles the toast
        } finally {
          patchState(store, { saving: false });
        }
      },
    };
  }),
);
