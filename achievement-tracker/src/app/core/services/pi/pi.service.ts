import { Injectable, Signal, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { PageMeta } from '@core/types/gql-page.types';
import type {
  Pi,
  CreatePiInput,
  PiStatus,
  ListPiPeriodsResponse,
  CreatePiPeriodResponse,
  UpdatePiPeriodResponse,
  DeletePiPeriodResponse,
  UnassignProjectsFromPiPeriodResponse,
  AssignProjectsToPiPeriodResponse,
  ProjectMetricScoreInput,
  SubmitProjectMetricScoresResponse,
  SubmitProjectPiObjectiveScoresResponse,
  SubmitProjectPiObjectiveScoresVars,
  PiObjectiveInput,
  ListPiPeriodsVars,
  CreatePiPeriodVars,
  UpdatePiPeriodVars,
  DeletePiPeriodVars,
  UnassignProjectsFromPiPeriodVars,
  AssignProjectsToPiPeriodVars,
  SubmitProjectMetricScoresVars,
  PiLoadParams,
  GetPiPeriodResponse,
  GetPiPeriodVars,
  GetJustEndedPiResponse,
  GetProjectScoresWithTargetAchievementResponse,
  GetProjectScoresWithTargetAchievementVars,
  ProjectPiObjective,
  GetProjectPiObjectivesResponse,
  GetProjectPiObjectivesVars,
  DeletePiObjectiveScoreResponse,
  DeletePiObjectiveScoreVars,
  FinalizeProjectScoresResponse,
  FinalizeProjectScoresVars,
  FinalizeAllProjectScoresResponse,
  FinalizeAllProjectScoresVars,
  SubmitBatchProjectMetricScoresResponse,
  SubmitBatchProjectMetricScoresVars,
  SubmitBatchProjectPiObjectiveScoresResponse,
  SubmitBatchProjectPiObjectiveScoresVars,
  FileUploadMetadataInput,
  PiTargetAchievementExportData,
  GetPiTargetAchievementExportDataResponse,
  GetPiTargetAchievementExportDataVars,
  BatchMetricScoreImportResult,
  BatchPiObjectiveImportResult,
  FinalizePiPeriodResponse,
  FinalizePiPeriodVars,
} from '@core/types/pi.types';
import {
  LIST_PI_PERIODS,
  GET_PI_PERIOD,
  GET_JUST_ENDED_PI,
  GET_PROJECT_SCORES_WITH_TARGET_ACHIEVEMENT,
  GET_PROJECT_PI_OBJECTIVES,
  GET_PI_TARGET_ACHIEVEMENT_EXPORT_DATA,
} from '@graphql/queries/pi.queries';
import {
  CREATE_PI_PERIOD,
  UPDATE_PI_PERIOD,
  DELETE_PI_PERIOD,
  UNASSIGN_PROJECTS_FROM_PI_PERIOD,
  ASSIGN_PROJECTS_TO_PI_PERIOD,
  SUBMIT_PROJECT_METRIC_SCORES,
  SUBMIT_PROJECT_PI_OBJECTIVE_SCORES,
  DELETE_PI_OBJECTIVE_SCORE,
  FINALIZE_PROJECT_SCORES,
  FINALIZE_ALL_PROJECT_SCORES,
  SUBMIT_BATCH_PROJECT_METRIC_SCORES,
  SUBMIT_BATCH_PROJECT_PI_OBJECTIVE_SCORES,
  FINALIZE_PI_PERIOD,
} from '@graphql/mutations/pi.mutations';

@Injectable({ providedIn: 'root' })
export class PiService {
  public readonly piPeriods: Signal<Pi[]>;
  public readonly loading: Signal<boolean>;
  public readonly meta: Signal<PageMeta>;
  public readonly justEndedPi: Signal<Pi | null>;

  private readonly _piPeriods = signal<Pi[]>([]);
  private readonly _loading = signal(false);
  private readonly _meta = signal<PageMeta>({ totalElements: 0, totalPages: 1, currentPage: 0 });
  private readonly _justEndedPi = signal<Pi | null>(null);
  private readonly apollo = inject(Apollo);

  constructor() {
    this.piPeriods = this._piPeriods.asReadonly();
    this.loading = this._loading.asReadonly();
    this.meta = this._meta.asReadonly();
    this.justEndedPi = this._justEndedPi.asReadonly();
  }

  public async loadJustEndedPi(): Promise<Pi | null> {
    try {
      const { data } = await firstValueFrom(
        this.apollo.query<GetJustEndedPiResponse, Record<string, never>>({
          query: GET_JUST_ENDED_PI,
          variables: {},
          fetchPolicy: 'network-only',
        }),
      );
      const pi = data?.justEndedPi ?? null;
      this._justEndedPi.set(pi);
      return pi;
    } catch {
      this._justEndedPi.set(null);
      return null;
    }
  }

  public async load(params: PiLoadParams = {}): Promise<void> {
    this._loading.set(true);
    try {
      const { data } = await firstValueFrom(
        this.apollo.query<ListPiPeriodsResponse, ListPiPeriodsVars>({
          query: LIST_PI_PERIODS,
          variables: {
            input: {
              name: params.name || '',
              status: params.status || null,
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
        this._piPeriods.set(data.piPeriods.content);
        this._meta.set(data.piPeriods.meta);
      }
    } catch {
      // Apollo errorLink handles the toast
    } finally {
      this._loading.set(false);
    }
  }

  public async getById(id: string): Promise<Pi> {
    const { data } = await firstValueFrom(
      this.apollo.query<GetPiPeriodResponse, GetPiPeriodVars>({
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
      this.apollo.query<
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
      this.apollo.mutate<CreatePiPeriodResponse, CreatePiPeriodVars>({
        mutation: CREATE_PI_PERIOD,
        variables: {
          input: {
            startDate: this.toDateString(input.startDate),
            endDate: this.toDateString(input.endDate),
            frameworkId: Number.parseInt(input.scoringFrameworkId, 10),
          },
        },
      }),
    );
    if (!result.data?.createNewPiPeriod) throw new Error('Failed to create PI period.');
    this._piPeriods.update((list) => [result.data!.createNewPiPeriod, ...list]);
  }

  public async activate(id: string): Promise<void> {
    await this.setStatus(id, 'ONGOING');
  }

  public async deactivate(id: string): Promise<void> {
    await this.setStatus(id, 'UPCOMING');
  }

  public async finalize(id: string): Promise<void> {
    const result = await firstValueFrom(
      this.apollo.mutate<FinalizePiPeriodResponse, FinalizePiPeriodVars>({
        mutation: FINALIZE_PI_PERIOD,
        variables: { id },
      }),
    );
    if (!result.data?.finalizePiPeriod) throw new Error('Failed to finalize PI period.');
    this._piPeriods.update((list) =>
      list.map((pi) => (pi.id === id ? result.data!.finalizePiPeriod : pi)),
    );
  }

  public async delete(id: string): Promise<void> {
    await firstValueFrom(
      this.apollo.mutate<DeletePiPeriodResponse, DeletePiPeriodVars>({
        mutation: DELETE_PI_PERIOD,
        variables: { id: Number.parseInt(id, 10) },
      }),
    );
    this._piPeriods.update((list) => list.filter((pi) => pi.id !== id));
  }

  public async unassignProjects(piPeriodId: string, projectIds: string[]): Promise<void> {
    try {
      await firstValueFrom(
        this.apollo.mutate<UnassignProjectsFromPiPeriodResponse, UnassignProjectsFromPiPeriodVars>({
          mutation: UNASSIGN_PROJECTS_FROM_PI_PERIOD,
          variables: { piPeriodId, projectIds },
        }),
      );
    } catch {
      throw new Error('Failed to unassign projects from PI.');
    }
  }

  public async assignProjects(piPeriodId: string, projectIds: string[]): Promise<void> {
    try {
      await firstValueFrom(
        this.apollo.mutate<AssignProjectsToPiPeriodResponse, AssignProjectsToPiPeriodVars>({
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
        this.apollo.mutate<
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
      this.apollo.query<GetProjectPiObjectivesResponse, GetProjectPiObjectivesVars>({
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
      this.apollo.mutate<DeletePiObjectiveScoreResponse, DeletePiObjectiveScoreVars>({
        mutation: DELETE_PI_OBJECTIVE_SCORE,
        variables: { id },
      }),
    );
  }

  public async computeTargetAchievement(projectId: string, piPeriodId: string): Promise<void> {
    await firstValueFrom(
      this.apollo.mutate<FinalizeProjectScoresResponse, FinalizeProjectScoresVars>({
        mutation: FINALIZE_PROJECT_SCORES,
        variables: { projectId, piPeriodId },
      }),
    );
  }

  public async computePiTargetAchievement(piPeriodId: string): Promise<void> {
    await firstValueFrom(
      this.apollo.mutate<FinalizeAllProjectScoresResponse, FinalizeAllProjectScoresVars>({
        mutation: FINALIZE_ALL_PROJECT_SCORES,
        variables: { piPeriodId },
      }),
    );
  }

  public async getPiTargetAchievementExportData(
    piPeriodId: string,
  ): Promise<PiTargetAchievementExportData> {
    const { data } = await firstValueFrom(
      this.apollo.query<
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
      this.apollo.mutate<SubmitProjectMetricScoresResponse, SubmitProjectMetricScoresVars>({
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
      this.apollo.mutate<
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
      this.apollo.mutate<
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
      this.apollo.mutate<UpdatePiPeriodResponse, UpdatePiPeriodVars>({
        mutation: UPDATE_PI_PERIOD,
        variables: { id: Number.parseInt(id, 10), input: { status } },
      }),
    );
    this._piPeriods.update((list) => list.map((pi) => (pi.id === id ? { ...pi, status } : pi)));
  }

  private toDateString(date: Date): string {
    return date.toISOString().split('T')[0];
  }
}
