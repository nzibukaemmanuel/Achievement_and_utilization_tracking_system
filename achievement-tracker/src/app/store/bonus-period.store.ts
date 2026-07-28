import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState,
  withHooks,
} from '@ngrx/signals';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import type {
  BonusPeriodListItem,
  CreateBonusPeriodInput,
  UpdateBonusPeriodInput,
} from '@core/types/bonus-period.types';
import { BonusPeriodState } from '@core/types/store.types';

function toDateString(date: Date): string {
  return date.toISOString().split('T')[0];
}

export const BonusPeriodStore = signalStore(
  withState<BonusPeriodState>({
    searchQuery: '',
    statusFilter: '',
    dateRangeStart: null,
    dateRangeEnd: null,
    showCreateModal: false,
    openMenuId: null,
    currentPage: 1,
    pendingDeleteBonusPeriod: null,
  }),
  withComputed((store) => {
    const bonusPeriodService = inject(BonusPeriodService);
    const piService = inject(PiService);

    const filteredBonusPeriods = computed(() => {
      const query = store.searchQuery().toLowerCase();
      const status = store.statusFilter();
      const rangeStart = store.dateRangeStart();
      const rangeEnd = store.dateRangeEnd();
      return bonusPeriodService.bonusPeriods().filter((bp) => {
        if (query && !bp.code.toLowerCase().includes(query)) return false;
        if (status && bp.status !== status) return false;
        if (rangeStart && bp.endDate < rangeStart) return false;
        if (rangeEnd && bp.startDate > rangeEnd) return false;
        return true;
      });
    });

    const totalPages = computed(() =>
      Math.max(1, Math.ceil(filteredBonusPeriods().length / PAGE_SIZE)),
    );

    return {
      bonusPeriods: computed(() => bonusPeriodService.bonusPeriods()),
      loading: computed(() => bonusPeriodService.loading()),
      piOptions: computed(() =>
        piService
          .piPeriods()
          .filter((pi) => pi.status === 'COMPLETED')
          .map((pi) => ({ value: pi.id, label: pi.code })),
      ),
      filteredBonusPeriods,
      totalElements: computed(() => filteredBonusPeriods().length),
      totalPages,
      paginatedBonusPeriods: computed(() => {
        const page = store.currentPage();
        const start = (page - 1) * PAGE_SIZE;
        return filteredBonusPeriods().slice(start, start + PAGE_SIZE);
      }),
      pageRangeEnd: computed(() =>
        Math.min(store.currentPage() * PAGE_SIZE, filteredBonusPeriods().length),
      ),
      pageNumbers: computed(() => buildPageNumbers(totalPages(), store.currentPage())),
    };
  }),
  withMethods((store) => {
    const bonusPeriodService = inject(BonusPeriodService);
    const toast = inject(ToastService);

    return {
      setSearchQuery(query: string): void {
        patchState(store, { searchQuery: query, currentPage: 1 });
      },
      filterByStatus(value: string): void {
        patchState(store, { statusFilter: value, currentPage: 1 });
      },
      setDateRangeStart(date: Date | null): void {
        patchState(store, { dateRangeStart: date ? toDateString(date) : null, currentPage: 1 });
      },
      setDateRangeEnd(date: Date | null): void {
        patchState(store, { dateRangeEnd: date ? toDateString(date) : null, currentPage: 1 });
      },
      goToPage(n: number): void {
        patchState(store, { currentPage: n });
      },
      nextPage(): void {
        const max = store.totalPages();
        patchState(store, (s) => ({ currentPage: Math.min(s.currentPage + 1, max) }));
      },
      prevPage(): void {
        patchState(store, (s) => ({ currentPage: Math.max(s.currentPage - 1, 1) }));
      },
      openCreateModal(): void {
        patchState(store, { showCreateModal: true });
      },
      closeCreateModal(): void {
        patchState(store, { showCreateModal: false });
      },
      toggleMenu(id: string): void {
        patchState(store, (s) => ({ openMenuId: s.openMenuId === id ? null : id }));
      },
      closeMenu(): void {
        patchState(store, { openMenuId: null });
      },
      async createBonusPeriod(input: CreateBonusPeriodInput): Promise<void> {
        await bonusPeriodService.create(input);
        toast.success('Utilization period created successfully');
      },
      async updateBonusPeriod(
        id: string,
        input: UpdateBonusPeriodInput,
        silent = false,
      ): Promise<void> {
        const bonusPeriod = store.bonusPeriods().find((bp) => bp.id === id);
        if (bonusPeriod && bonusPeriod.status !== 'UPCOMING' && bonusPeriod.status !== 'ACTIVE') {
          toast.error('Only a utilization period that is Upcoming or Active can be edited.');
          return;
        }
        await bonusPeriodService.update(id, input);
        if (!silent) toast.success('Utilization period updated successfully');
      },
      async getAssignedPiPeriodId(bonusPeriodId: string): Promise<string | null> {
        const detail = await bonusPeriodService.getById(bonusPeriodId);
        return detail.piPeriod?.id ?? null;
      },
      async assignPiPeriod(bonusPeriodId: string, piPeriodId: string): Promise<void> {
        await bonusPeriodService.assignPiPeriod(bonusPeriodId, piPeriodId);
        toast.success('PI period assigned successfully.');
      },
      async unassignPiPeriod(bonusPeriodId: string): Promise<void> {
        await bonusPeriodService.unassignPiPeriod(bonusPeriodId);
        toast.success('PI period unassigned.');
      },
      async activate(bonusPeriod: BonusPeriodListItem): Promise<void> {
        await bonusPeriodService.activate(bonusPeriod.id);
        toast.success(`${bonusPeriod.code} activated successfully.`);
      },
      async finalizeStaffingCaps(bonusPeriod: BonusPeriodListItem): Promise<void> {
        if (bonusPeriod.status !== 'COMPUTING') {
          toast.error('Only a utilization period in Computing status can have caps finalized.');
          return;
        }
        await bonusPeriodService.finalizeStaffingCaps(bonusPeriod.id);
        toast.success(`${bonusPeriod.code} caps finalized. Pending finance review.`);
      },
      async submitFinanceApproval(bonusPeriod: BonusPeriodListItem): Promise<void> {
        if (bonusPeriod.status !== 'FINANCE_REVIEW') {
          toast.error(
            'Finance approval can only be submitted for periods in Finance Review status.',
          );
          return;
        }
        await bonusPeriodService.submitFinanceApproval(bonusPeriod.id);
        toast.success(`${bonusPeriod.code} approved. Period is now finalized.`);
      },
      async closeBonusPeriod(bonusPeriod: BonusPeriodListItem): Promise<void> {
        if (bonusPeriod.status !== 'FINALIZED') {
          toast.error('Only a finalized utilization period can be closed.');
          return;
        }
        await bonusPeriodService.closeBonusPeriod(bonusPeriod.id);
        toast.success(`${bonusPeriod.code} closed.`);
      },
      openDeleteConfirm(bonusPeriod: BonusPeriodListItem): void {
        patchState(store, { pendingDeleteBonusPeriod: bonusPeriod });
      },
      cancelDelete(): void {
        patchState(store, { pendingDeleteBonusPeriod: null });
      },
      async confirmDelete(): Promise<void> {
        const bonusPeriod = store.pendingDeleteBonusPeriod();
        patchState(store, { pendingDeleteBonusPeriod: null });
        if (!bonusPeriod) return;
        await bonusPeriodService.delete(bonusPeriod.id);
        toast.success(`${bonusPeriod.code} deleted successfully.`);
      },
    };
  }),
  withHooks({
    onInit() {
      void inject(BonusPeriodService).load();
      void inject(PiService).load({ status: 'COMPLETED' });
    },
  }),
);
