import { Injectable, computed, inject, signal } from '@angular/core';
import { PageMeta } from '@core/types/gql-page.types';
import type {
  AssignProjectsToPiPeriodResponse,
  AssignProjectsToPiPeriodVars,
  BatchMetricScoreImportResult,
  BatchPiObjectiveImportResult,
  ComputeProjectFeedbackScoresResponse,
  ComputeProjectFeedbackScoresVars,
  CreatePiInput,
  CreatePiPeriodResponse,
  CreatePiPeriodVars,
  DeletePiObjectiveScoreResponse,
  DeletePiObjectiveScoreVars,
  DeletePiPeriodResponse,
  DeletePiPeriodVars,
  FileUploadMetadataInput,
  FinalizeAllProjectScoresResponse,
  FinalizeAllProjectScoresVars,
  FinalizePiPeriodResponse,
  FinalizePiPeriodVars,
  FinalizeProjectScoresResponse,
  FinalizeProjectScoresVars,
  GetJustEndedPiResponse,
  GetPiPeriodResponse,
  GetPiPeriodVars,
  GetPiTargetAchievementExportDataResponse,
  GetPiTargetAchievementExportDataVars,
  GetProjectPiObjectivesResponse,
  GetProjectPiObjectivesVars,
  GetProjectScoresWithTargetAchievementResponse,
  GetProjectScoresWithTargetAchievementVars,
  ListPiPeriodsResponse,
  ListPiPeriodsVars,
  Pi,
  PiLoadParams,
  PiObjectiveInput,
  PiStatus,
  PiTargetAchievementExportData,
  ProjectFeedbackScore,
  ProjectMetricScoreInput,
  ProjectPiObjective,
  SubmitBatchProjectMetricScoresResponse,
  SubmitBatchProjectMetricScoresVars,
  SubmitBatchProjectPiObjectiveScoresResponse,
  SubmitBatchProjectPiObjectiveScoresVars,
  SubmitProjectMetricScoresResponse,
  SubmitProjectMetricScoresVars,
  SubmitProjectPiObjectiveScoresResponse,
  SubmitProjectPiObjectiveScoresVars,
  UnassignProjectsFromPiPeriodResponse,
  UnassignProjectsFromPiPeriodVars,
  UpdatePiPeriodResponse,
  UpdatePiPeriodVars,
} from '@core/types/pi.types';
import {
  ASSIGN_PROJECTS_TO_PI_PERIOD,
  COMPUTE_PROJECT_FEEDBACK_SCORES,
  CREATE_PI_PERIOD,
  DELETE_PI_OBJECTIVE_SCORE,
  DELETE_PI_PERIOD,
  FINALIZE_ALL_PROJECT_SCORES,
  FINALIZE_PI_PERIOD,
  FINALIZE_PROJECT_SCORES,
  SUBMIT_BATCH_PROJECT_METRIC_SCORES,
  SUBMIT_BATCH_PROJECT_PI_OBJECTIVE_SCORES,
  SUBMIT_PROJECT_METRIC_SCORES,
  SUBMIT_PROJECT_PI_OBJECTIVE_SCORES,
  UNASSIGN_PROJECTS_FROM_PI_PERIOD,
  UPDATE_PI_PERIOD,
} from '@graphql/mutations/pi.mutations';
import {
  GET_JUST_ENDED_PI,
  GET_PI_PERIOD,
  GET_PI_TARGET_ACHIEVEMENT_EXPORT_DATA,
  GET_PROJECT_PI_OBJECTIVES,
  GET_PROJECT_SCORES_WITH_TARGET_ACHIEVEMENT,
  LIST_PI_PERIODS,
} from '@graphql/queries/pi.queries';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class PiService {
  public readonly piPeriods = signal<Pi[]>([]);
  public readonly loading = signal(false);
  public readonly meta = signal<PageMeta>({ totalElements: 0, totalPages: 1, currentPage: 0 });
  public readonly justEndedPi = signal<Pi | null>(null);

  public readonly tableRows = signal<Pi[]>([]);
  public readonly tableMeta = signal<PageMeta>({ totalElements: 0, totalPages: 1, currentPage: 0 });
  public readonly tableLoading = signal(false);

  private readonly _apollo = inject(Apollo);
  private readonly _hasLoadedAll = signal(false);

  public readonly computingPeriod = computed(() => {
    const computing = this.piPeriods().filter((p) => p.status === 'COMPUTING');
    return computing.length === 1 ? computing[0] : null;
  });

  public async loadJustEndedPi(): Promise<Pi | null> {
    try {
      const { data } = await firstValueFrom(
        this._apollo.query<GetJustEndedPiResponse, Record<string, never>>({
          query: GET_JUST_ENDED_PI,
          variables: {},
          fetchPolicy: 'network-only',
        }),
      );
      const pi = data?.justEndedPi ?? null;
      this.justEndedPi.set(pi);
      return pi;
    } catch {
      this.justEndedPi.set(null);
      return null;
    }
  }

  public loadIfNeeded(): void {
    if (this._hasLoadedAll()) return;
    void this.load();
  }

  public async load(params: PiLoadParams = {}): Promise<void> {
    this.loading.set(true);
    try {
      const { data } = await firstValueFrom(
        this._apollo.query<ListPiPeriodsResponse, ListPiPeriodsVars>({
          query: LIST_PI_PERIODS,
          variables: {
            input: {
              name: params.name ?? '',
              status: params.status ?? null,
              page: {
                page: (params.page ?? 1) - 1,
                pageSize: 1000,
                sortBy: 'startDate',
                sortDirection: 'DESC',
              },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (data) {
        this.piPeriods.set(data.piPeriods.content);
        this.meta.set(data.piPeriods.meta);
      }
    } finally {
      this.loading.set(false);
      if (!params.name && !params.status) this._hasLoadedAll.set(true);
    }
  }

  public async loadTablePage(params: {
    page: number;
    pageSize: number;
    name?: string;
    status?: string;
  }): Promise<void> {
    this.tableLoading.set(true);
    try {
      const { data } = await firstValueFrom(
        this._apollo.query<ListPiPeriodsResponse, ListPiPeriodsVars>({
          query: LIST_PI_PERIODS,
          variables: {
            input: {
              name: params.name ?? '',
              status: params.status ?? null,
              page: {
                page: params.page - 1,
                pageSize: params.pageSize,
                sortBy: 'startDate',
                sortDirection: 'DESC',
              },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (data) {
        this.tableRows.set(data.piPeriods.content);
        this.tableMeta.set(data.piPeriods.meta);
      }
    } finally {
      this.tableLoading.set(false);
    }
  }

  public async getById(id: string): Promise<Pi> {
    const { data } = await firstValueFrom(
      this._apollo.query<GetPiPeriodResponse, GetPiPeriodVars>({
        query: GET_PI_PERIOD,
        variables: { id },
        fetchPolicy: 'network-only',
      }),
    );
    if (!data?.piPeriod) throw new Error('PI period not found.');
    return data.piPeriod;
  }

  public async getProjectScores(
    piPeriodId: string,
  ): Promise<
    GetProjectScoresWithTargetAchievementResponse['getProjectScoresWithTargetAchievement']
  > {
    const { data } = await firstValueFrom(
      this._apollo.query<
        GetProjectScoresWithTargetAchievementResponse,
        GetProjectScoresWithTargetAchievementVars
      >({
        query: GET_PROJECT_SCORES_WITH_TARGET_ACHIEVEMENT,
        variables: { piPeriodId },
        fetchPolicy: 'network-only',
      }),
    );
    if (!data?.getProjectScoresWithTargetAchievement) {
      throw new Error('Project scores not found.');
    }
    return data.getProjectScoresWithTargetAchievement;
  }

  public async create(input: CreatePiInput): Promise<void> {
    if (!input.startDate || !input.endDate) throw new Error('Start and end dates are required.');
    const result = await firstValueFrom(
      this._apollo.mutate<CreatePiPeriodResponse, CreatePiPeriodVars>({
        mutation: CREATE_PI_PERIOD,
        variables: {
          input: {
            code: input.code,
            startDate: this.toDateString(input.startDate),
            endDate: this.toDateString(input.endDate),
            frameworkId: Number.parseInt(input.scoringFrameworkId, 10),
          },
        },
      }),
    );
    if (!result.data?.createNewPiPeriod) throw new Error('Failed to create PI period.');
    this.piPeriods.update((list) => [result.data!.createNewPiPeriod, ...list]);
  }

  public async update(id: string, input: CreatePiInput): Promise<void> {
    if (!input.startDate || !input.endDate) throw new Error('Start and end dates are required.');
    const result = await firstValueFrom(
      this._apollo.mutate<UpdatePiPeriodResponse, UpdatePiPeriodVars>({
        mutation: UPDATE_PI_PERIOD,
        variables: {
          id: Number.parseInt(id, 10),
          input: {
            code: input.code,
            startDate: this.toDateString(input.startDate),
            endDate: this.toDateString(input.endDate),
            frameworkId: Number.parseInt(input.scoringFrameworkId, 10),
          },
        },
      }),
    );
    if (!result.data?.updatePiPeriod) throw new Error('Failed to update PI period.');
    this.piPeriods.update((list) =>
      list.map((pi) => (pi.id === id ? result.data!.updatePiPeriod : pi)),
    );
  }

  public async activate(id: string): Promise<void> {
    await this.setStatus(id, 'ONGOING');
  }

  public async deactivate(id: string): Promise<void> {
    await this.setStatus(id, 'UPCOMING');
  }

  public async finalize(id: string): Promise<void> {
    const result = await firstValueFrom(
      this._apollo.mutate<FinalizePiPeriodResponse, FinalizePiPeriodVars>({
        mutation: FINALIZE_PI_PERIOD,
        variables: { id },
      }),
    );
    if (!result.data?.finalizePiPeriod) throw new Error('Failed to finalize PI period.');
    this.piPeriods.update((list) =>
      list.map((pi) => (pi.id === id ? result.data!.finalizePiPeriod : pi)),
    );
  }

  public async delete(id: string): Promise<void> {
    await firstValueFrom(
      this._apollo.mutate<DeletePiPeriodResponse, DeletePiPeriodVars>({
        mutation: DELETE_PI_PERIOD,
        variables: { id: Number.parseInt(id, 10) },
      }),
    );
    this.piPeriods.update((list) => list.filter((pi) => pi.id !== id));
  }

  public async unassignProjects(piPeriodId: string, projectIds: string[]): Promise<void> {
    try {
      await firstValueFrom(
        this._apollo.mutate<UnassignProjectsFromPiPeriodResponse, UnassignProjectsFromPiPeriodVars>(
          {
            mutation: UNASSIGN_PROJECTS_FROM_PI_PERIOD,
            variables: { piPeriodId, projectIds },
          },
        ),
      );
    } catch {
      throw new Error('Failed to unassign projects from PI.');
    }
  }

  public async assignProjects(piPeriodId: string, projectIds: string[]): Promise<void> {
    try {
      await firstValueFrom(
        this._apollo.mutate<AssignProjectsToPiPeriodResponse, AssignProjectsToPiPeriodVars>({
          mutation: ASSIGN_PROJECTS_TO_PI_PERIOD,
          variables: { piPeriodId, projectIds },
        }),
      );
    } catch {
      throw new Error('Failed to assign projects to PI.');
    }
  }
  public async submitProjectPiObjectiveScores(
    projectId: string,
    piPeriodId: string,
    objectives: PiObjectiveInput[],
  ): Promise<void> {
    try {
      await firstValueFrom(
        this._apollo.mutate<
          SubmitProjectPiObjectiveScoresResponse,
          SubmitProjectPiObjectiveScoresVars
        >({
          mutation: SUBMIT_PROJECT_PI_OBJECTIVE_SCORES,
          variables: { input: { projectId, piPeriodId, objectives } },
        }),
      );
    } catch {
      throw new Error('Failed to submit PI objective scores.');
    }
  }

  public async getProjectPiObjectives(
    projectId: string,
    periodId: string,
  ): Promise<ProjectPiObjective[]> {
    const { data } = await firstValueFrom(
      this._apollo.query<GetProjectPiObjectivesResponse, GetProjectPiObjectivesVars>({
        query: GET_PROJECT_PI_OBJECTIVES,
        variables: {
          input: {
            filter: { projectId, periodId },
            page: { page: 0, pageSize: 100, sortBy: 'createdAt', sortDirection: 'DESC' },
          },
        },
        fetchPolicy: 'network-only',
      }),
    );
    return data?.projectPiObjectives?.content ?? [];
  }

  public async deletePiObjectiveScore(id: string): Promise<void> {
    await firstValueFrom(
      this._apollo.mutate<DeletePiObjectiveScoreResponse, DeletePiObjectiveScoreVars>({
        mutation: DELETE_PI_OBJECTIVE_SCORE,
        variables: { id },
      }),
    );
  }

  public async computeTargetAchievement(projectId: string, piPeriodId: string): Promise<void> {
    await firstValueFrom(
      this._apollo.mutate<FinalizeProjectScoresResponse, FinalizeProjectScoresVars>({
        mutation: FINALIZE_PROJECT_SCORES,
        variables: { projectId, piPeriodId },
      }),
    );
  }

  public async computePiTargetAchievement(piPeriodId: string): Promise<void> {
    await firstValueFrom(
      this._apollo.mutate<FinalizeAllProjectScoresResponse, FinalizeAllProjectScoresVars>({
        mutation: FINALIZE_ALL_PROJECT_SCORES,
        variables: { piPeriodId },
      }),
    );
  }

  public async computeProjectFeedbackScores(piPeriodId: string): Promise<ProjectFeedbackScore[]> {
    const result = await firstValueFrom(
      this._apollo.mutate<ComputeProjectFeedbackScoresResponse, ComputeProjectFeedbackScoresVars>({
        mutation: COMPUTE_PROJECT_FEEDBACK_SCORES,
        variables: { piPeriodId },
      }),
    );
    return result.data?.computeProjectFeedbackScores ?? [];
  }

  public async getPiTargetAchievementExportData(
    piPeriodId: string,
  ): Promise<PiTargetAchievementExportData> {
    const { data } = await firstValueFrom(
      this._apollo.query<
        GetPiTargetAchievementExportDataResponse,
        GetPiTargetAchievementExportDataVars
      >({
        query: GET_PI_TARGET_ACHIEVEMENT_EXPORT_DATA,
        variables: { piPeriodId },
        fetchPolicy: 'network-only',
      }),
    );
    if (!data?.getPiTargetAchievementExportData) {
      throw new Error('Export data not found.');
    }
    return data.getPiTargetAchievementExportData;
  }

  public async submitProjectMetricScores(
    periodId: string,
    projectId: string,
    scores: ProjectMetricScoreInput[],
  ): Promise<void> {
    await firstValueFrom(
      this._apollo.mutate<SubmitProjectMetricScoresResponse, SubmitProjectMetricScoresVars>({
        mutation: SUBMIT_PROJECT_METRIC_SCORES,
        variables: { periodId, input: { projectId, scores } },
      }),
    );
  }

  public async submitBatchProjectMetricScores(
    periodId: string,
    inputs: Array<{ projectId: string; scores: ProjectMetricScoreInput[] }>,
    fileUploadMetadata?: FileUploadMetadataInput,
    force?: boolean,
  ): Promise<BatchMetricScoreImportResult> {
    const result = await firstValueFrom(
      this._apollo.mutate<
        SubmitBatchProjectMetricScoresResponse,
        SubmitBatchProjectMetricScoresVars
      >({
        mutation: SUBMIT_BATCH_PROJECT_METRIC_SCORES,
        variables: { periodId, inputs, fileUploadMetadata, force },
      }),
    );
    return result.data!.submitBatchProjectMetricScores;
  }

  public async submitBatchProjectPiObjectiveScores(
    inputs: Array<{ projectId: string; piPeriodId: string; objectives: PiObjectiveInput[] }>,
    fileUploadMetadata?: FileUploadMetadataInput,
    force?: boolean,
  ): Promise<BatchPiObjectiveImportResult> {
    const result = await firstValueFrom(
      this._apollo.mutate<
        SubmitBatchProjectPiObjectiveScoresResponse,
        SubmitBatchProjectPiObjectiveScoresVars
      >({
        mutation: SUBMIT_BATCH_PROJECT_PI_OBJECTIVE_SCORES,
        variables: { inputs, fileUploadMetadata, force },
      }),
    );
    return result.data!.submitBatchProjectPiObjectiveScores;
  }

  private async setStatus(id: string, status: PiStatus): Promise<void> {
    await firstValueFrom(
      this._apollo.mutate<UpdatePiPeriodResponse, UpdatePiPeriodVars>({
        mutation: UPDATE_PI_PERIOD,
        variables: { id: Number.parseInt(id, 10), input: { status } },
      }),
    );
    this.piPeriods.update((list) => list.map((pi) => (pi.id === id ? { ...pi, status } : pi)));
  }

  private toDateString(date: Date): string {
    return date.toISOString().split('T')[0];
  }
}
