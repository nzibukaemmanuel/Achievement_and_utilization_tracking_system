import { Injectable, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { PAGE_SIZE } from '@helpers/pagination.utils';
import type { PageMeta } from '@core/types/gql-page.types';
import type {
  AssignClientProjectsResponse,
  AssignClientProjectsVars,
  AssignPiPeriodResponse,
  AssignPiPeriodVars,
  BonusPeriod,
  BonusPeriodFinanceApprovalLogResponse,
  BonusPeriodFinanceApprovalLogVars,
  BonusPeriodListItem,
  BonusPeriodLoadParams,
  CloseBonusPeriodResponse,
  CloseBonusPeriodVars,
  CreateBonusPeriodInput,
  CreateBonusPeriodResponse,
  CreateBonusPeriodVars,
  DeleteBonusPeriodResponse,
  DeleteBonusPeriodVars,
  FinalizeStaffingCapsResponse,
  FinalizeStaffingCapsVars,
  GetBonusPeriodResponse,
  GetBonusPeriodVars,
  JustEndedBonusPeriodResponse,
  ListBonusPeriodsResponse,
  ListBonusPeriodsVars,
  SubmitFinanceApprovalResponse,
  SubmitFinanceApprovalVars,
  UnassignClientProjectsResponse,
  UnassignPiPeriodResponse,
  UnassignPiPeriodVars,
  UpdateBonusPeriodInput,
  UpdateBonusPeriodResponse,
  UpdateBonusPeriodVars,
} from '@core/types/bonus-period.types';
import {
  ASSIGN_CLIENT_PROJECTS_TO_BONUS_PERIOD,
  ASSIGN_PI_PERIOD_TO_BONUS_PERIOD,
  CLOSE_BONUS_PERIOD,
  CREATE_BONUS_PERIOD,
  DELETE_BONUS_PERIOD,
  FINALIZE_STAFFING_CAPS,
  SUBMIT_FINANCE_APPROVAL,
  UNASSIGN_CLIENT_PROJECTS_FROM_BONUS_PERIOD,
  UNASSIGN_PI_PERIOD_FROM_BONUS_PERIOD,
  UPDATE_BONUS_PERIOD,
} from '@graphql/mutations/bonus-period.mutations';
import {
  BONUS_PERIOD_FINANCE_APPROVAL_LOG,
  GET_BONUS_PERIOD,
  JUST_ENDED_BONUS_PERIOD,
  LIST_BONUS_PERIODS,
} from '@graphql/queries/bonus-period.queries';
import type { AuditLogEntry } from '@core/types/audit-log.types';

@Injectable({ providedIn: 'root' })
export class BonusPeriodService {
  public readonly bonusPeriods = signal<BonusPeriodListItem[]>([]);
  public readonly loading = signal(false);
  public readonly meta = signal<PageMeta>({ totalElements: 0, totalPages: 1, currentPage: 0 });

  private readonly _apollo = inject(Apollo);
  private readonly _hasLoadedAll = signal(false);

  /** Fetches the unfiltered Bonus Period list only if it hasn't already been loaded — avoids
   *  re-flashing the list page's loading spinner on every revisit (its store is destroyed
   *  and recreated on each navigation, but this service is a root singleton, so its data
   *  should persist for the session). Status-filtered calls always go through `load()`
   *  directly and don't affect this flag. */
  public loadIfNeeded(): void {
    if (this._hasLoadedAll()) return;
    void this.load();
  }

  public async load(params: BonusPeriodLoadParams = {}): Promise<void> {
    this.loading.set(true);
    try {
      const { data } = await firstValueFrom(
        this._apollo.query<ListBonusPeriodsResponse, ListBonusPeriodsVars>({
          query: LIST_BONUS_PERIODS,
          variables: {
            input: {
              code: params.code ?? null,
              status: params.status ?? null,
              page: {
                page: (params.page ?? 1) - 1,
                pageSize: params.pageSize ?? PAGE_SIZE,
                sortBy: 'startDate',
                sortDirection: 'DESC',
              },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (data) {
        this.bonusPeriods.set(data.bonusPeriods.content);
        this.meta.set(data.bonusPeriods.meta);
      }
    } finally {
      this.loading.set(false);
      if (!params.code && !params.status) this._hasLoadedAll.set(true);
    }
  }

  public async getJustEndedBonusPeriod(): Promise<BonusPeriodListItem | null> {
    const { data } = await firstValueFrom(
      this._apollo.query<JustEndedBonusPeriodResponse>({
        query: JUST_ENDED_BONUS_PERIOD,
        fetchPolicy: 'network-only',
      }),
    );
    return data?.justEndedBonusPeriod ?? null;
  }

  public async getFinanceApprovalLog(bonusPeriodId: string): Promise<AuditLogEntry | null> {
    const { data } = await firstValueFrom(
      this._apollo.query<BonusPeriodFinanceApprovalLogResponse, BonusPeriodFinanceApprovalLogVars>({
        query: BONUS_PERIOD_FINANCE_APPROVAL_LOG,
        variables: { bonusPeriodId },
        fetchPolicy: 'network-only',
      }),
    );
    return data?.bonusPeriodFinanceApprovalLog ?? null;
  }

  public async getById(id: string): Promise<BonusPeriod> {
    const { data } = await firstValueFrom(
      this._apollo.query<GetBonusPeriodResponse, GetBonusPeriodVars>({
        query: GET_BONUS_PERIOD,
        variables: { id },
        fetchPolicy: 'network-only',
      }),
    );
    if (!data?.bonusPeriod) throw new Error('Utilization period not found.');
    return data.bonusPeriod;
  }

  public async create(input: CreateBonusPeriodInput): Promise<void> {
    const result = await firstValueFrom(
      this._apollo.mutate<CreateBonusPeriodResponse, CreateBonusPeriodVars>({
        mutation: CREATE_BONUS_PERIOD,
        variables: {
          input: {
            startDate: this.toDateString(input.startDate),
            endDate: this.toDateString(input.endDate),
          },
        },
      }),
    );
    if (!result.data?.createBonusPeriod) throw new Error('Failed to create utilization period.');
    this.bonusPeriods.update((list) => [result.data!.createBonusPeriod, ...list]);
  }

  public async update(id: string, input: UpdateBonusPeriodInput): Promise<void> {
    const result = await firstValueFrom(
      this._apollo.mutate<UpdateBonusPeriodResponse, UpdateBonusPeriodVars>({
        mutation: UPDATE_BONUS_PERIOD,
        variables: {
          id,
          input: {
            startDate: this.toDateString(input.startDate),
            endDate: this.toDateString(input.endDate),
          },
        },
      }),
    );
    if (!result.data?.updateBonusPeriod) throw new Error('Failed to update utilization period.');
    this.bonusPeriods.update((list) =>
      list.map((bp) => (bp.id === id ? result.data!.updateBonusPeriod : bp)),
    );
  }

  public async activate(id: string): Promise<void> {
    const result = await firstValueFrom(
      this._apollo.mutate<UpdateBonusPeriodResponse, UpdateBonusPeriodVars>({
        mutation: UPDATE_BONUS_PERIOD,
        variables: { id, input: { status: 'ACTIVE' } },
      }),
    );
    if (!result.data?.updateBonusPeriod) throw new Error('Failed to activate utilization period.');
    this.bonusPeriods.update((list) =>
      list.map((bp) => (bp.id === id ? result.data!.updateBonusPeriod : bp)),
    );
  }

  public async finalizeStaffingCaps(id: string): Promise<void> {
    const result = await firstValueFrom(
      this._apollo.mutate<FinalizeStaffingCapsResponse, FinalizeStaffingCapsVars>({
        mutation: FINALIZE_STAFFING_CAPS,
        variables: { id },
      }),
    );
    if (!result.data?.finalizeStaffingCaps) throw new Error('Failed to finalize staffing caps.');
    this.bonusPeriods.update((list) =>
      list.map((bp) => (bp.id === id ? result.data!.finalizeStaffingCaps : bp)),
    );
  }

  public async submitFinanceApproval(id: string): Promise<void> {
    const result = await firstValueFrom(
      this._apollo.mutate<SubmitFinanceApprovalResponse, SubmitFinanceApprovalVars>({
        mutation: SUBMIT_FINANCE_APPROVAL,
        variables: { id },
      }),
    );
    if (!result.data?.submitFinanceApproval) throw new Error('Failed to submit finance approval.');
    this.bonusPeriods.update((list) =>
      list.map((bp) => (bp.id === id ? result.data!.submitFinanceApproval : bp)),
    );
  }

  public async closeBonusPeriod(id: string): Promise<void> {
    const result = await firstValueFrom(
      this._apollo.mutate<CloseBonusPeriodResponse, CloseBonusPeriodVars>({
        mutation: CLOSE_BONUS_PERIOD,
        variables: { id },
      }),
    );
    if (!result.data?.closeBonusPeriod) throw new Error('Failed to close utilization period.');
    this.bonusPeriods.update((list) =>
      list.map((bp) => (bp.id === id ? result.data!.closeBonusPeriod : bp)),
    );
  }

  public async delete(id: string): Promise<void> {
    await firstValueFrom(
      this._apollo.mutate<DeleteBonusPeriodResponse, DeleteBonusPeriodVars>({
        mutation: DELETE_BONUS_PERIOD,
        variables: { id },
      }),
    );
    this.bonusPeriods.update((list) => list.filter((bp) => bp.id !== id));
  }

  public async assignPiPeriod(bonusPeriodId: string, piPeriodId: string): Promise<BonusPeriod> {
    const result = await firstValueFrom(
      this._apollo.mutate<AssignPiPeriodResponse, AssignPiPeriodVars>({
        mutation: ASSIGN_PI_PERIOD_TO_BONUS_PERIOD,
        variables: { input: { bonusPeriodId, piPeriodId } },
        context: { silentBadRequest: true },
      }),
    );
    if (!result.data?.assignPiPeriodToBonusPeriod) throw new Error('Failed to assign PI period.');
    return result.data.assignPiPeriodToBonusPeriod;
  }

  public async unassignPiPeriod(bonusPeriodId: string): Promise<BonusPeriod> {
    const result = await firstValueFrom(
      this._apollo.mutate<UnassignPiPeriodResponse, UnassignPiPeriodVars>({
        mutation: UNASSIGN_PI_PERIOD_FROM_BONUS_PERIOD,
        variables: { bonusPeriodId },
        context: { silentBadRequest: true },
      }),
    );
    if (!result.data?.unassignPiPeriodFromBonusPeriod)
      throw new Error('Failed to unassign PI period.');
    return result.data.unassignPiPeriodFromBonusPeriod;
  }

  public async assignClientProjects(
    bonusPeriodId: string,
    projectIds: string[],
  ): Promise<BonusPeriod> {
    const result = await firstValueFrom(
      this._apollo.mutate<AssignClientProjectsResponse, AssignClientProjectsVars>({
        mutation: ASSIGN_CLIENT_PROJECTS_TO_BONUS_PERIOD,
        variables: { input: { bonusPeriodId, projectIds } },
      }),
    );
    if (!result.data?.assignClientProjectsToBonusPeriod)
      throw new Error('Failed to assign client projects.');
    return result.data.assignClientProjectsToBonusPeriod;
  }

  public async unassignClientProjects(
    bonusPeriodId: string,
    projectIds: string[],
  ): Promise<BonusPeriod> {
    const result = await firstValueFrom(
      this._apollo.mutate<UnassignClientProjectsResponse, AssignClientProjectsVars>({
        mutation: UNASSIGN_CLIENT_PROJECTS_FROM_BONUS_PERIOD,
        variables: { input: { bonusPeriodId, projectIds } },
      }),
    );
    if (!result.data?.unassignClientProjectsFromBonusPeriod)
      throw new Error('Failed to unassign client projects.');
    return result.data.unassignClientProjectsFromBonusPeriod;
  }

  private toDateString(date: Date): string {
    return date.toISOString().split('T')[0];
  }
}
