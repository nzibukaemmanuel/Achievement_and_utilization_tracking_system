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
  BonusPeriodListItem,
  BonusPeriodLoadParams,
  CreateBonusPeriodInput,
  CreateBonusPeriodResponse,
  CreateBonusPeriodVars,
  DeleteBonusPeriodResponse,
  DeleteBonusPeriodVars,
  FinalizeBonusPeriodResponse,
  FinalizeBonusPeriodVars,
  GetBonusPeriodResponse,
  GetBonusPeriodVars,
  ListBonusPeriodsResponse,
  ListBonusPeriodsVars,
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
  CREATE_BONUS_PERIOD,
  DELETE_BONUS_PERIOD,
  FINALIZE_BONUS_PERIOD,
  UNASSIGN_CLIENT_PROJECTS_FROM_BONUS_PERIOD,
  UNASSIGN_PI_PERIOD_FROM_BONUS_PERIOD,
  UPDATE_BONUS_PERIOD,
} from '@graphql/mutations/bonus-period.mutations';
import { GET_BONUS_PERIOD, LIST_BONUS_PERIODS } from '@graphql/queries/bonus-period.queries';

@Injectable({ providedIn: 'root' })
export class BonusPeriodService {
  public readonly bonusPeriods = signal<BonusPeriodListItem[]>([]);
  public readonly loading = signal(false);
  public readonly meta = signal<PageMeta>({ totalElements: 0, totalPages: 1, currentPage: 0 });

  private readonly apollo = inject(Apollo);

  public async load(params: BonusPeriodLoadParams = {}): Promise<void> {
    this.loading.set(true);
    try {
      const { data } = await firstValueFrom(
        this.apollo.query<ListBonusPeriodsResponse, ListBonusPeriodsVars>({
          query: LIST_BONUS_PERIODS,
          variables: {
            input: {
              code: params.code || null,
              status: params.status || null,
              page: {
                page: (params.page ?? 1) - 1,
                pageSize: params.pageSize ?? PAGE_SIZE,
                sortBy: 'startDate',
                sortDirection: 'DESC',
              },
            },
          },
        }),
      );
      if (data) {
        this.bonusPeriods.set(data.bonusPeriods.content);
        this.meta.set(data.bonusPeriods.meta);
      }
    } finally {
      this.loading.set(false);
    }
  }

  public async listAll(): Promise<BonusPeriodListItem[]> {
    const { data } = await firstValueFrom(
      this.apollo.query<ListBonusPeriodsResponse, ListBonusPeriodsVars>({
        query: LIST_BONUS_PERIODS,
        variables: {
          input: {
            code: null,
            status: null,

            page: { page: 0, pageSize: 1000, sortBy: 'startDate', sortDirection: 'DESC' },
          },
        },
        fetchPolicy: 'network-only',
      }),
    );
    return data?.bonusPeriods.content ?? [];
  }

  public async getById(id: string): Promise<BonusPeriod> {
    const { data } = await firstValueFrom(
      this.apollo.query<GetBonusPeriodResponse, GetBonusPeriodVars>({
        query: GET_BONUS_PERIOD,
        variables: { id },
      }),
    );
    if (!data?.bonusPeriod) throw new Error('Bonus period not found.');
    return data.bonusPeriod;
  }

  public async create(input: CreateBonusPeriodInput): Promise<void> {
    const result = await firstValueFrom(
      this.apollo.mutate<CreateBonusPeriodResponse, CreateBonusPeriodVars>({
        mutation: CREATE_BONUS_PERIOD,
        variables: {
          input: {
            startDate: this.toDateString(input.startDate),
            endDate: this.toDateString(input.endDate),
          },
        },
      }),
    );
    if (!result.data?.createBonusPeriod) throw new Error('Failed to create bonus period.');
    this.bonusPeriods.update((list) => [result.data!.createBonusPeriod, ...list]);
  }

  public async update(id: string, input: UpdateBonusPeriodInput): Promise<void> {
    const result = await firstValueFrom(
      this.apollo.mutate<UpdateBonusPeriodResponse, UpdateBonusPeriodVars>({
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
    if (!result.data?.updateBonusPeriod) throw new Error('Failed to update bonus period.');
    this.bonusPeriods.update((list) =>
      list.map((bp) => (bp.id === id ? result.data!.updateBonusPeriod : bp)),
    );
  }

  public async activate(id: string): Promise<void> {
    const result = await firstValueFrom(
      this.apollo.mutate<UpdateBonusPeriodResponse, UpdateBonusPeriodVars>({
        mutation: UPDATE_BONUS_PERIOD,
        variables: { id, input: { status: 'ACTIVE' } },
      }),
    );
    if (!result.data?.updateBonusPeriod) throw new Error('Failed to activate bonus period.');
    this.bonusPeriods.update((list) =>
      list.map((bp) => (bp.id === id ? result.data!.updateBonusPeriod : bp)),
    );
  }

  public async finalize(id: string): Promise<void> {
    const result = await firstValueFrom(
      this.apollo.mutate<FinalizeBonusPeriodResponse, FinalizeBonusPeriodVars>({
        mutation: FINALIZE_BONUS_PERIOD,
        variables: { id },
      }),
    );
    if (!result.data?.finalizeBonusPeriod) throw new Error('Failed to finalize bonus period.');
    this.bonusPeriods.update((list) =>
      list.map((bp) => (bp.id === id ? result.data!.finalizeBonusPeriod : bp)),
    );
  }

  public async delete(id: string): Promise<void> {
    await firstValueFrom(
      this.apollo.mutate<DeleteBonusPeriodResponse, DeleteBonusPeriodVars>({
        mutation: DELETE_BONUS_PERIOD,
        variables: { id },
      }),
    );
    this.bonusPeriods.update((list) => list.filter((bp) => bp.id !== id));
  }

  public async assignPiPeriod(bonusPeriodId: string, piPeriodId: string): Promise<BonusPeriod> {
    const result = await firstValueFrom(
      this.apollo.mutate<AssignPiPeriodResponse, AssignPiPeriodVars>({
        mutation: ASSIGN_PI_PERIOD_TO_BONUS_PERIOD,
        variables: { input: { bonusPeriodId, piPeriodId } },
      }),
    );
    if (!result.data?.assignPiPeriodToBonusPeriod) throw new Error('Failed to assign PI period.');
    return result.data.assignPiPeriodToBonusPeriod;
  }

  public async unassignPiPeriod(bonusPeriodId: string): Promise<BonusPeriod> {
    const result = await firstValueFrom(
      this.apollo.mutate<UnassignPiPeriodResponse, UnassignPiPeriodVars>({
        mutation: UNASSIGN_PI_PERIOD_FROM_BONUS_PERIOD,
        variables: { bonusPeriodId },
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
      this.apollo.mutate<AssignClientProjectsResponse, AssignClientProjectsVars>({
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
      this.apollo.mutate<UnassignClientProjectsResponse, AssignClientProjectsVars>({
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
