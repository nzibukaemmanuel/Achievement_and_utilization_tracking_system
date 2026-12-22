import { Injectable, computed, inject, signal } from '@angular/core';
import { PageMeta } from '@core/types/gql-page.types';
import type {
  AssignFrameworksToPiPeriodResponse,
  AssignFrameworksToPiPeriodVars,
  AssignProjectsToPiPeriodResponse,
  AssignProjectsToPiPeriodVars,
  AssignFrameworkToProjectsResponse,
  AssignFrameworkToProjectsVars,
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
  ProjectScoresWithTargetAchievement,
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
  RemoveFrameworkFromPiPeriodResponse,
  RemoveFrameworkFromPiPeriodVars,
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
  ASSIGN_FRAMEWORKS_TO_PI_PERIOD,
  ASSIGN_PROJECTS_TO_PI_PERIOD,
  ASSIGN_FRAMEWORK_TO_PROJECTS,
  COMPUTE_PROJECT_FEEDBACK_SCORES,
  CREATE_PI_PERIOD,
  DELETE_PI_OBJECTIVE_SCORE,
  DELETE_PI_PERIOD,
  FINALIZE_ALL_PROJECT_SCORES,
  FINALIZE_PI_PERIOD,
  FINALIZE_PROJECT_SCORES,
  REMOVE_FRAMEWORK_FROM_PI_PERIOD,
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
import {
  SYNC_OPERATIONAL_STABILITY,
  SYNC_PROJECT_OPERATIONAL_STABILITY,
} from '@graphql/mutations/operational-stability.mutations';
import { GET_OPERATIONAL_STABILITY } from '@graphql/queries/operational-stability.queries';
import type {
  GetOperationalStabilityResponse,
  GetOperationalStabilityVars,
  OperationalStabilityMetric,
  StabilitySyncResult,
  SyncOperationalStabilityResponse,
  SyncProjectOperationalStabilityResponse,
} from '@core/types/operational-stability.types';
import { toLocalIsoDate } from '@helpers/date.utils';
import { CombinedGraphQLErrors } from '@apollo/client';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';

/** The backend refused a framework assignment (a business rule, not a failure of the request). */
export class FrameworkAssignmentRefusedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FrameworkAssignmentRefusedError';
  }
}

/**
 * The backend refused to change a project's framework because scores were already submitted for
 * it in this PI. The assignment can be retried with `force`, which deletes those scores.
 */
export class FrameworkChangeBlockedError extends FrameworkAssignmentRefusedError {
  constructor(
    message: string,
    /** The projects the backend named, or none when it could not be read from the message. */
    public readonly blockedProjectIds: readonly string[],
  ) {
    super(message);
    this.name = 'FrameworkChangeBlockedError';
  }
}

/** The backend refused to take frameworks out of a PI because projects in it still use them. */
export class FrameworkRemovalBlockedError extends Error {
  constructor(public readonly frameworkIds: readonly string[]) {
    super('The scoring frameworks are still assigned to projects in this PI.');
    this.name = 'FrameworkRemovalBlockedError';
  }
}

const SCORES_SUBMITTED_PATTERN = /scores have already been submitted/i;
const BLOCKED_PROJECTS_PATTERN = /for project (\d+(?:, \d+)*) in PI period/i;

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

  /** Scores of the projects assigned to one framework; the backend scopes this query to a framework. */
  public async getProjectScores(
    piPeriodId: string,
    frameworkId: string,
  ): Promise<ProjectScoresWithTargetAchievement> {
    const { data } = await firstValueFrom(
      this._apollo.query<
        GetProjectScoresWithTargetAchievementResponse,
        GetProjectScoresWithTargetAchievementVars
      >({
        query: GET_PROJECT_SCORES_WITH_TARGET_ACHIEVEMENT,
        variables: { piPeriodId, frameworkId },
        fetchPolicy: 'network-only',
      }),
    );
    if (!data?.getProjectScoresWithTargetAchievement) {
      throw new Error('Project scores not found.');
    }
    return data.getProjectScoresWithTargetAchievement;
  }

  /**
   * Scores across several frameworks, merged into one result. A project has one framework per PI,
   * so each project appears once, and the metric columns are the frameworks' columns united by name.
   */
  public async getProjectScoresForFrameworks(
    piPeriodId: string,
    frameworkIds: readonly string[],
  ): Promise<ProjectScoresWithTargetAchievement> {
    if (frameworkIds.length === 0) {
      return { piPeriod: { id: piPeriodId, code: '' }, metricColumns: [], projectScores: [] };
    }
    const results = await Promise.all(
      frameworkIds.map((frameworkId) => this.getProjectScores(piPeriodId, frameworkId)),
    );
    const metricColumns = [...new Set(results.flatMap((r) => r.metricColumns))];
    const projectScores = results.flatMap((result) =>
      result.projectScores.map((row) => ({
        ...row,
        metricScores: metricColumns.map((column) => {
          const index = result.metricColumns.indexOf(column);
          return index >= 0 ? (row.metricScores[index] ?? null) : null;
        }),
      })),
    );
    return { piPeriod: results[0].piPeriod, metricColumns, projectScores };
  }

  /** Creates the PI and returns its id. */
  public async create(input: CreatePiInput): Promise<string> {
    if (!input.startDate || !input.endDate) throw new Error('Start and end dates are required.');
    const result = await firstValueFrom(
      this._apollo.mutate<CreatePiPeriodResponse, CreatePiPeriodVars>({
        mutation: CREATE_PI_PERIOD,
        variables: {
          input: {
            code: input.code,
            startDate: this.toDateString(input.startDate),
            endDate: this.toDateString(input.endDate),
            frameworkIds: input.scoringFrameworkIds,
          },
        },
      }),
    );
    if (!result.data?.createNewPiPeriod) throw new Error('Failed to create PI period.');
    this.piPeriods.update((list) => [result.data!.createNewPiPeriod, ...list]);
    return result.data.createNewPiPeriod.id;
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
          },
        },
      }),
    );
    if (!result.data?.updatePiPeriod) throw new Error('Failed to update PI period.');
    this.piPeriods.update((list) =>
      list.map((pi) => (pi.id === id ? result.data!.updatePiPeriod : pi)),
    );
    await this.syncFrameworks(id, input.scoringFrameworkIds);
  }

  /** Adds the frameworks to the PI's pool. The backend rejects one that is already in it. */
  public async addFrameworks(piId: string, frameworkIds: readonly string[]): Promise<void> {
    if (frameworkIds.length === 0) return;
    const result = await firstValueFrom(
      this._apollo.mutate<AssignFrameworksToPiPeriodResponse, AssignFrameworksToPiPeriodVars>({
        mutation: ASSIGN_FRAMEWORKS_TO_PI_PERIOD,
        variables: {
          input: {
            piPeriodId: Number.parseInt(piId, 10),
            frameworkIds: frameworkIds.map((id) => Number.parseInt(id, 10)),
          },
        },
      }),
    );
    if (!result.data?.assignFrameworksToPiPeriod) {
      throw new Error('Failed to assign the scoring frameworks to the PI.');
    }
  }

  /** Syncs Operational Stability for every project of the PI; the backend saves each score. */
  public async syncOperationalStability(piId: string): Promise<StabilitySyncResult[]> {
    const result = await firstValueFrom(
      this._apollo.mutate<SyncOperationalStabilityResponse, { piPeriodId: string }>({
        mutation: SYNC_OPERATIONAL_STABILITY,
        variables: { piPeriodId: piId },
      }),
    );
    return result.data?.syncOperationalStability ?? [];
  }

  /**
   * The saved Operational Stability of each project of a PI: its value, how the last sync ended,
   * when it last succeeded, and any value held for review. A project whose metric cannot be loaded
   * or was never synced is left out, so one failure never hides the others.
   */
  public async getStabilityMetrics(
    piId: string,
    projectIds: readonly string[],
  ): Promise<OperationalStabilityMetric[]> {
    const metrics = await Promise.all(
      projectIds.map(async (projectId) => {
        try {
          const { data } = await firstValueFrom(
            this._apollo.query<GetOperationalStabilityResponse, GetOperationalStabilityVars>({
              query: GET_OPERATIONAL_STABILITY,
              variables: { projectId, piPeriodId: piId },
              fetchPolicy: 'network-only',
            }),
          );
          return data?.operationalStability ?? null;
        } catch {
          return null;
        }
      }),
    );
    return metrics.filter((metric): metric is OperationalStabilityMetric => metric !== null);
  }

  /** Syncs Operational Stability for one project of the PI; the backend saves the score. */
  public async syncProjectOperationalStability(
    projectId: string,
    piId: string,
  ): Promise<StabilitySyncResult> {
    const result = await firstValueFrom(
      this._apollo.mutate<
        SyncProjectOperationalStabilityResponse,
        { projectId: string; piPeriodId: string }
      >({
        mutation: SYNC_PROJECT_OPERATIONAL_STABILITY,
        variables: { projectId, piPeriodId: piId },
      }),
    );
    if (!result.data?.syncProjectOperationalStability) {
      throw new Error('Operational Stability could not be synced.');
    }
    return result.data.syncProjectOperationalStability;
  }

  /** Takes a framework out of the PI's pool. The backend refuses while projects use it. */
  public async removeFramework(piId: string, frameworkId: string): Promise<void> {
    let result;
    try {
      result = await firstValueFrom(
        this._apollo.mutate<RemoveFrameworkFromPiPeriodResponse, RemoveFrameworkFromPiPeriodVars>({
          mutation: REMOVE_FRAMEWORK_FROM_PI_PERIOD,
          variables: { piPeriodId: piId, frameworkId },
          context: { silentBadRequest: true },
        }),
      );
    } catch (error: unknown) {
      const refused =
        CombinedGraphQLErrors.is(error) &&
        error.errors.some((e) => e.extensions?.['classification'] === 'BAD_REQUEST');
      throw refused ? new FrameworkRemovalBlockedError([frameworkId]) : error;
    }
    if (!result.data?.removeFrameworkFromPiPeriod) {
      throw new Error('Failed to remove the scoring framework from the PI.');
    }
  }

  /** Makes the PI's pool match `desiredIds`, sending only the frameworks that differ. */
  private async syncFrameworks(piId: string, desiredIds: readonly string[]): Promise<void> {
    const current = new Set((await this.getById(piId)).scoringFrameworks?.map((f) => f.id));
    const desired = new Set(desiredIds);
    await this.addFrameworks(
      piId,
      [...desired].filter((id) => !current.has(id)),
    );
    const outcomes = await Promise.allSettled(
      [...current].filter((id) => !desired.has(id)).map((id) => this.removeFramework(piId, id)),
    );
    const blockedIds: string[] = [];
    for (const outcome of outcomes) {
      if (outcome.status !== 'rejected') continue;
      if (!(outcome.reason instanceof FrameworkRemovalBlockedError)) throw outcome.reason;
      blockedIds.push(...outcome.reason.frameworkIds);
    }
    if (blockedIds.length > 0) throw new FrameworkRemovalBlockedError(blockedIds);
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

  /**
   * Scores the projects with the framework in this PI, replacing any framework they had. The
   * backend needs the framework to be active and in the PI's pool, and the projects on the PI.
   *
   * Once scores have been submitted for a project, the backend refuses to change its framework
   * (FrameworkChangeBlockedError). Retrying with `force` deletes those scores and makes the change.
   * Other refusals by the backend throw FrameworkAssignmentRefusedError with its message; these are
   * not reported by the global error handler, so the caller must show them.
   */
  public async assignFrameworkToProjects(
    piPeriodId: string,
    frameworkId: string,
    projectIds: readonly string[],
    force = false,
  ): Promise<void> {
    try {
      await firstValueFrom(
        this._apollo.mutate<AssignFrameworkToProjectsResponse, AssignFrameworkToProjectsVars>({
          mutation: ASSIGN_FRAMEWORK_TO_PROJECTS,
          variables: {
            input: {
              scoringFrameworkId: Number.parseInt(frameworkId, 10),
              piPeriodId: Number.parseInt(piPeriodId, 10),
              projectIds: projectIds.map((id) => Number.parseInt(id, 10)),
              ...(force ? { force: true } : {}),
            },
          },
          context: { silentBadRequest: true },
        }),
      );
    } catch (error: unknown) {
      throw this.toAssignmentError(error);
    }
  }

  private toAssignmentError(error: unknown): Error {
    if (CombinedGraphQLErrors.is(error)) {
      const refusal = error.errors.find((e) => e.extensions?.['classification'] === 'BAD_REQUEST');
      if (refusal) {
        const message = refusal.message ?? 'The scoring framework could not be assigned.';
        if (SCORES_SUBMITTED_PATTERN.test(message)) {
          const ids = BLOCKED_PROJECTS_PATTERN.exec(message)?.[1]?.split(', ') ?? [];
          return new FrameworkChangeBlockedError(message, ids);
        }
        return new FrameworkAssignmentRefusedError(message);
      }
    }
    return new Error('Failed to assign the scoring framework to the projects.');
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
    return toLocalIsoDate(date);
  }
}
