import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
import { PiStatus } from '@core/enums/pi-status.enum';
import type { ObjectiveScoreRow } from '@core/types/project.types';
import type { PiObjectiveScoresState } from '@core/types/store.types';
import { createObjectiveScoreRow } from '@core/data/project.data';

type RowError = { objectiveScore?: string; businessValueRank?: string };

function computeRowError(row: ObjectiveScoreRow): RowError {
  const rowError: RowError = {};
  if (row.objectiveScore !== '') {
    const score = Number(row.objectiveScore.replace('%', ''));
    if (!Number.isNaN(score)) {
      if (score < 0) rowError.objectiveScore = 'Score must not be less than 0';
      else if (score > 100) rowError.objectiveScore = 'Score must not exceed 100';
    }
  }
  if (row.businessValueRank !== '') {
    const bv = Number(row.businessValueRank);
    if (!Number.isNaN(bv)) {
      if (bv <= 0) rowError.businessValueRank = 'Business value rank must be greater than 0';
      else if (bv > 10) rowError.businessValueRank = 'Business value rank must not exceed 10';
    }
  }
  return rowError;
}

export const PiObjectiveScoresStore = signalStore(
  withState<PiObjectiveScoresState>({
    piId: '',
    projectId: null,
    projectName: '',
    piCode: '',
    piStatus: null,
    returnTab: 'projects',
    rows: [],
    loading: false,
    saving: false,
    pendingDeleteRowId: null,
  }),
  withComputed((store) => ({
    isReadOnly: computed(() => store.piStatus() === PiStatus.Completed),
    breadcrumbItems: computed(() => [
      { label: 'Program Increments', routerLink: '/pi' },
      {
        label: store.piCode() || store.piId(),
        routerLink: `/pi/${store.piId()}`,
        queryParams: { tab: store.returnTab() },
      },
      { label: 'PI Objective Scores' },
    ]),
    rowErrors: computed(() => {
      const errors: Record<string, RowError> = {};
      for (const row of store.rows()) {
        const rowError = computeRowError(row);
        if (Object.keys(rowError).length > 0) errors[row.id] = rowError;
      }
      return errors;
    }),
    hasErrors: computed(() =>
      store.rows().some((row) => Object.keys(computeRowError(row)).length > 0),
    ),
    allRowsFilled: computed(
      () =>
        store.rows().length > 0 &&
        store
          .rows()
          .every(
            (row) =>
              row.objective.trim() !== '' &&
              row.objectiveScore !== '' &&
              row.businessValueRank !== '',
          ),
    ),
  })),
  withMethods((store) => {
    const piService = inject(PiService);
    const toast = inject(ToastService);
    const router = inject(Router);
    let nextRowId = 1;

    const normalizePercent = (raw: string): string => {
      const trimmed = raw.trim();
      if (trimmed === '') return '';
      const digitsOnly = trimmed.replace(/\D/g, '');
      if (!digitsOnly) return '';
      return `${digitsOnly}%`;
    };

    const loadObjectives = async (): Promise<void> => {
      const projectId = store.projectId();
      const piId = store.piId();
      if (!projectId || !piId) {
        patchState(store, { rows: [createObjectiveScoreRow(`row-${nextRowId++}`)] });
        return;
      }
      patchState(store, { loading: true });
      try {
        const objectives = await piService.getProjectPiObjectives(projectId, piId);
        patchState(store, {
          loading: false,
          rows:
            objectives.length > 0
              ? objectives.map((obj) => ({
                  id: `row-${nextRowId++}`,
                  isDefault: false,
                  existingId: obj.id,
                  objective: obj.objective,
                  objectiveScore: `${obj.achievementScore}%`,
                  businessValueRank: `${obj.businessValueRank}`,
                  businessValue: obj.businessValue ?? '',
                  description: obj.description ?? '',
                }))
              : [createObjectiveScoreRow(`row-${nextRowId++}`)],
        });
      } catch {
        patchState(store, {
          loading: false,
          rows: [createObjectiveScoreRow(`row-${nextRowId++}`)],
        });
      }
    };

    return {
      async init(
        piId: string,
        projectId: string | null,
        returnTab = 'projects',
        projectName = '',
      ): Promise<void> {
        patchState(store, { piId, projectId, returnTab, projectName });
        if (piId) {
          piService
            .getById(piId)
            .then((pi) => patchState(store, { piCode: pi.code, piStatus: pi.status }))
            .catch(() => {});
        }
        await loadObjectives();
      },

      addRow(): void {
        if (store.piStatus() === PiStatus.Completed) return;
        patchState(store, (s) => ({
          rows: [...s.rows, createObjectiveScoreRow(`row-${nextRowId++}`, false)],
        }));
      },

      duplicateRow(rowId: string): void {
        if (store.piStatus() === PiStatus.Completed) return;
        patchState(store, (s) => {
          const index = s.rows.findIndex((r) => r.id === rowId);
          if (index === -1) return s;
          const { objective, objectiveScore, businessValueRank, businessValue, description } =
            s.rows[index];
          const copy: ObjectiveScoreRow = {
            id: `row-${nextRowId++}`,
            isDefault: false,
            objective,
            objectiveScore,
            businessValueRank,
            businessValue,
            description,
          };
          return { rows: [...s.rows.slice(0, index + 1), copy, ...s.rows.slice(index + 1)] };
        });
      },

      requestDeleteRow(rowId: string): void {
        if (store.piStatus() === PiStatus.Completed) return;
        const row = store.rows().find((r) => r.id === rowId);
        if (row?.isDefault) return;
        patchState(store, { pendingDeleteRowId: rowId });
      },

      async confirmDeleteRow(): Promise<void> {
        const rowId = store.pendingDeleteRowId();
        if (!rowId) return;

        const row = store.rows().find((r) => r.id === rowId);
        if (row?.existingId) {
          try {
            await piService.deletePiObjectiveScore(row.existingId);
          } catch {
            patchState(store, { pendingDeleteRowId: null });
            return;
          }
        }

        patchState(store, (s) => {
          const remaining = s.rows.filter((r) => r.id !== rowId);
          return {
            rows:
              remaining.length > 0
                ? remaining
                : [createObjectiveScoreRow(`row-${nextRowId++}`, true)],
            pendingDeleteRowId: null,
          };
        });
        toast.success('Row deleted successfully.');
      },

      cancelDeleteRow(): void {
        patchState(store, { pendingDeleteRowId: null });
      },

      updateRow(
        rowId: string,
        field: keyof Pick<
          ObjectiveScoreRow,
          'objective' | 'objectiveScore' | 'businessValueRank' | 'businessValue' | 'description'
        >,
        value: string,
      ): void {
        if (store.piStatus() === PiStatus.Completed) return;
        patchState(store, (s) => ({
          rows: s.rows.map((row) => {
            if (row.id !== rowId) return row;
            const normalized = field === 'objectiveScore' ? normalizePercent(value) : value;
            return {
              ...row,
              [field]: normalized,
              isDefault: row.isDefault && normalized.trim() === '',
            };
          }),
        }));
      },

      async save(): Promise<void> {
        const projectId = store.projectId();
        const piId = store.piId();
        if (store.piStatus() === PiStatus.Completed) return;
        if (!projectId) {
          toast.error('No project selected.');
          return;
        }

        const objectives = store.rows().map((row) => {
          const businessValueRank = Number(row.businessValueRank);
          const achievementScore = Number(row.objectiveScore.replace('%', ''));
          return {
            objective: row.objective,
            businessValueRank: Number.isNaN(businessValueRank) ? 0 : businessValueRank,
            achievementScore: Number.isNaN(achievementScore) ? 0 : achievementScore,
            businessValue: row.businessValue === '' ? undefined : row.businessValue,
            description: row.description === '' ? undefined : row.description,
          };
        });

        patchState(store, { saving: true });
        try {
          await piService.submitProjectPiObjectiveScores(projectId, piId, objectives);
          toast.success('Objective scores saved successfully.');
          void router.navigate(['/pi', piId], { queryParams: { tab: store.returnTab() } });
        } catch {
          // Apollo errorLink handles the toast
        } finally {
          patchState(store, { saving: false });
        }
      },
    };
  }),
);
