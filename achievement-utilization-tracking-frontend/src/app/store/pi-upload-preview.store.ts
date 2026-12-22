import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { CombinedGraphQLErrors } from '@apollo/client';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UploadPreviewStateService } from '@core/services/upload-preview-state.service';
import type { TableColumn, TableStatusConfig } from '@core/types/table.types';
import { normalizeObjectiveScore, parseObjectiveScore } from '@helpers/objective-score.utils';
import type { UploadedByUser } from '@core/types/user.types';

type PreviewRow = Record<string, string> & { id: string };

/** Rows are matched to projects by these, so they stay as uploaded. */
const READ_ONLY_COLUMNS: readonly string[] = ['Project ID', 'Project Name'];

type DuplicateError = {
  uploadedAt: string;
  uploadedBy: UploadedByUser;
  recordCount: number;
};

function buildProjectScoresInputs(
  rows: Record<string, string>[],
  metrics: Array<{ id: string; name: string }>,
  projectsByName: Map<string, string>,
): Array<{ projectId: string; scores: Array<{ metricId: string; achievedScore: number }> }> {
  return rows
    .map((row) => {
      const projectName = row['Project Name']?.trim();
      const projectId =
        (projectName && projectsByName.get(projectName.toLowerCase())) || row['Project ID'];
      return {
        projectId,
        scores: metrics
          .filter((m) => row[m.name] !== undefined && row[m.name] !== '')
          .map((m) => ({ metricId: m.id, achievedScore: Number(row[m.name]) || 0 })),
      };
    })
    .filter((input) => input.projectId);
}

function buildPiObjectivesInputs(
  rows: Record<string, string>[],
  piId: string,
  projectsByName: Map<string, string>,
): Array<{
  projectId: string;
  piPeriodId: string;
  objectives: Array<{
    objective: string;
    businessValueRank: number;
    achievementScore: number;
    businessValue?: string;
    description?: string;
  }>;
}> {
  const grouped = new Map<
    string,
    Array<{
      objective: string;
      businessValueRank: number;
      achievementScore: number;
      businessValue?: string;
      description?: string;
    }>
  >();
  for (const row of rows) {
    const projectName = row['Project Name']?.trim();
    const projectId =
      (projectName && projectsByName.get(projectName.toLowerCase())) || row['Project ID'];
    if (!projectId) continue;
    if (!grouped.has(projectId)) grouped.set(projectId, []);
    grouped.get(projectId)!.push({
      objective: row['Title'] ?? '',
      businessValueRank: Number(row['Business Value Rank']) || 0,
      achievementScore: parseObjectiveScore(row['Objective Score']) || 0,
      businessValue: row['Business Value'] || undefined,
      description: row['Description'] || undefined,
    });
  }
  return Array.from(grouped.entries()).map(([projectId, objectives]) => ({
    projectId,
    piPeriodId: piId,
    objectives,
  }));
}

export const PiUploadPreviewStore = signalStore(
  withState({
    isSubmitting: false,
    duplicateError: null as DuplicateError | null,
    scoreConflictCount: null as number | null,
    /** True while the cells of the preview can be edited. */
    isEditing: false,
    /** True while the prompt asking whether to start editing is open. */
    editPromptOpen: false,
  }),
  withComputed(() => {
    const previewState = inject(UploadPreviewStateService);

    const isObjectivesType = computed(() => previewState.type() === 'pi-objectives');

    const isErrorRow = (row: Record<string, string>): boolean => {
      const bv = Number(row['Business Value Rank']);
      if (Number.isNaN(bv) || bv < 1 || bv > 10) return true;
      const osRaw = row['Objective Score'];
      if (!osRaw) return false;
      const os = parseObjectiveScore(osRaw);
      return Number.isNaN(os) || os < 0 || os > 100;
    };

    const errorCount = computed(() => {
      if (!isObjectivesType()) return 0;
      return previewState.rows().filter(isErrorRow).length;
    });

    return {
      piCode: computed(() => previewState.piCode()),
      type: computed(() => previewState.type()),
      rowCount: computed(() => previewState.rows().length),
      errorCount,
      validCount: computed(() => previewState.rows().length - errorCount()),
      editableColumns: computed(() =>
        previewState.columns().filter((col) => !READ_ONLY_COLUMNS.includes(col)),
      ),
      tableRows: computed((): PreviewRow[] =>
        previewState.rows().map((row, i) => {
          if (isObjectivesType()) {
            const tableRow: PreviewRow = {
              ...row,
              id: String(i),
              _status: isErrorRow(row) ? 'Error' : 'Ready',
            };
            if ('Objective Score' in row) {
              tableRow['Objective Score'] = normalizeObjectiveScore(row['Objective Score']);
            }
            return tableRow;
          }
          return { ...row, id: String(i) };
        }),
      ),
      tableColumns: computed((): TableColumn<PreviewRow>[] =>
        previewState.columns().map((col) => ({
          header: col,
          splitHeader: col.includes(' '),
          cell: (row: PreviewRow) => row[col] ?? '—',
        })),
      ),
      statusConfig: computed((): TableStatusConfig<PreviewRow> | null => {
        if (!isObjectivesType()) return null;
        return {
          value: (row: PreviewRow) => row['_status'] ?? 'Error',
          activeValue: 'Ready',
          activeClasses: 'border-brandSuccess-200 bg-brandSuccess-50 text-brandSuccess-800',
          inactiveClasses: 'border-brandError-200 bg-brandError-50 text-brandError-700',
        };
      }),
    };
  }),
  withMethods((store) => {
    const previewState = inject(UploadPreviewStateService);
    const piService = inject(PiService);
    const toast = inject(ToastService);
    const router = inject(Router);

    const submitProjectScores = async (
      piId: string,
      rows: Record<string, string>[],
      fileUploadMetadata: { fileName: string } | undefined,
      force: boolean,
    ): Promise<void> => {
      const metrics = previewState.metrics();
      const projectsByName = new Map(
        previewState.projects().map((p) => [p.name.toLowerCase(), p.id]),
      );
      const inputs = buildProjectScoresInputs(rows, metrics, projectsByName);
      const { saved, rowErrors } = await piService.submitBatchProjectMetricScores(
        piId,
        inputs,
        fileUploadMetadata,
        force || undefined,
      );
      if (rowErrors.length > 0) {
        if (saved.length > 0) {
          toast.success(`${saved.length} score(s) saved successfully.`);
        }
        const conflictCount = rowErrors.filter((e) =>
          e.messages.some((m) => m.includes('already exist')),
        ).length;
        if (!force && conflictCount > 0) {
          patchState(store, { isSubmitting: false, scoreConflictCount: conflictCount });
          return;
        }
        toast.error(
          `${rowErrors.length} project(s) could not be saved. Scores may already exist for this PI period.`,
        );
        patchState(store, { isSubmitting: false });
        return;
      }
      toast.success('Score Upload successful');
      previewState.clear();
      void router.navigate(['/pi', piId], { queryParams: { tab: 'project-scores' } });
    };

    const submitPiObjectives = async (
      piId: string,
      rows: Record<string, string>[],
      fileUploadMetadata: { fileName: string } | undefined,
      force: boolean,
    ): Promise<void> => {
      const validRows = rows.filter((row) => {
        const bv = Number(row['Business Value Rank']);
        if (Number.isNaN(bv) || bv < 1 || bv > 10) return false;
        const osRaw = row['Objective Score'];
        if (!osRaw) return true;
        const os = parseObjectiveScore(osRaw);
        return !Number.isNaN(os) && os >= 0 && os <= 100;
      });
      if (validRows.length === 0) {
        toast.error('No valid rows to save. Please fix the errors and try again.');
        patchState(store, { isSubmitting: false });
        return;
      }
      const projectsByName = new Map(
        previewState.projects().map((p) => [p.name.toLowerCase(), p.id]),
      );
      const inputs = buildPiObjectivesInputs(validRows, piId, projectsByName);
      const { saved, rowErrors } = await piService.submitBatchProjectPiObjectiveScores(
        inputs,
        fileUploadMetadata,
        force || undefined,
      );
      if (rowErrors.length > 0) {
        if (saved.length > 0) {
          toast.success(`${saved.length} objective(s) saved successfully.`);
        }
        toast.error(
          `${rowErrors.length} row(s) could not be saved. Please check the data and try again.`,
        );
        patchState(store, { isSubmitting: false });
        return;
      }
      toast.success('PI objective scores submitted successfully.');
      previewState.clear();
      void router.navigate(['/pi', piId], { queryParams: { tab: 'project-scores' } });
    };

    const handleSubmitError = (error: unknown): void => {
      if (
        CombinedGraphQLErrors.is(error) &&
        error.errors[0]?.extensions?.['code'] === 'DUPLICATE_FILE_UPLOAD'
      ) {
        const ext = error.errors[0].extensions as {
          uploadedAt: string;
          uploadedBy: UploadedByUser;
          recordCount: number;
        };
        patchState(store, {
          isSubmitting: false,
          duplicateError: {
            uploadedAt: ext['uploadedAt'],
            uploadedBy: ext['uploadedBy'],
            recordCount: ext['recordCount'],
          },
        });
        return;
      }
      const serverMessage =
        CombinedGraphQLErrors.is(error) && error.errors[0]?.message
          ? error.errors[0].message
          : 'Failed to submit scores. Please check the data and try again.';
      toast.error(serverMessage);
      patchState(store, { isSubmitting: false });
    };

    const submit = async (force = false): Promise<void> => {
      const piId = previewState.piId();
      const type = previewState.type();
      const rows = previewState.rows();
      const fileName = previewState.fileName();
      if (!piId || !type || rows.length === 0) return;

      const fileUploadMetadata = fileName ? { fileName } : undefined;
      patchState(store, { isSubmitting: true });

      try {
        if (type === 'project-scores') {
          await submitProjectScores(piId, rows, fileUploadMetadata, force);
        } else {
          await submitPiObjectives(piId, rows, fileUploadMetadata, force);
        }
      } catch (error) {
        handleSubmitError(error);
      }
    };

    return {
      /** Opens the prompt that asks the user whether to edit the previewed values. */
      requestEdit(): void {
        if (store.isSubmitting() || store.isEditing()) return;
        patchState(store, { editPromptOpen: true });
      },

      confirmEdit(): void {
        patchState(store, { editPromptOpen: false, isEditing: true });
      },

      cancelEdit(): void {
        patchState(store, { editPromptOpen: false });
      },

      /** Locks the cells again; the values already edited are kept. */
      stopEditing(): void {
        patchState(store, { isEditing: false });
      },

      /**
       * Edits one cell of the previewed file, once the user has agreed to edit. `rowId` is the table
       * row id (its index).
       */
      editCell(rowId: string, column: string, value: string): void {
        if (store.isSubmitting() || !store.isEditing()) return;
        if (!store.editableColumns().includes(column)) return;
        const rowIndex = Number(rowId);
        if (!Number.isInteger(rowIndex)) return;
        previewState.updateCell(
          rowIndex,
          column,
          column === 'Objective Score' ? normalizeObjectiveScore(value) : value,
        );
      },

      changeFile(): void {
        const piId = previewState.piId();
        const type = previewState.type();
        previewState.clear();
        void router.navigate(['/pi', piId], { queryParams: { openUpload: type } });
      },

      async save(): Promise<void> {
        await submit(false);
      },

      async confirmDuplicate(): Promise<void> {
        patchState(store, { duplicateError: null });
        await submit(true);
      },

      cancelDuplicate(): void {
        patchState(store, { duplicateError: null, isSubmitting: false });
      },

      async confirmScoreConflict(): Promise<void> {
        patchState(store, { scoreConflictCount: null });
        await submit(true);
      },

      cancelScoreConflict(): void {
        patchState(store, { scoreConflictCount: null, isSubmitting: false });
      },
    };
  }),
);
