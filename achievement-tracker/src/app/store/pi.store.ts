import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { PiService } from '@core/services/pi/pi.service';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ToastService } from '@core/services/toast/toast.service';
import { buildPageNumbers } from '@shared/utils/pagination.utils';
import type { Pi, CreatePiInput } from '@core/types/pi.types';
import { PiState } from '@core/types/store.types';

export const PiStore = signalStore(
  withState<PiState>({
    searchQuery: '',
    statusFilter: '',
    showCreateModal: false,
    openMenuId: null,
    currentPage: 1,
  }),
  withComputed((store) => {
    const piService = inject(PiService);
    const frameworksService = inject(ScoringFrameworksService);

    const meta = computed(() => piService.meta());
    const totalPages = computed(() => Math.max(1, meta().totalPages));

    return {
      piPeriods: computed(() => piService.piPeriods()),
      loading: computed(() => piService.loading()),
      frameworkOptions: computed(() =>
        frameworksService.frameworks().map((f) => ({ value: f.id, label: f.name })),
      ),
      totalPages,
      totalElements: computed(() => meta().totalElements),
      pageNumbers: computed(() => buildPageNumbers(totalPages(), store.currentPage())),
    };
  }),
  withMethods((store) => {
    const piService = inject(PiService);
    const toast = inject(ToastService);
    piService.load();

    const reload = () =>
      piService.load({
        name: store.searchQuery(),
        status: store.statusFilter(),
        page: store.currentPage(),
      });

    return {
      setSearchQuery(query: string): void {
        patchState(store, { searchQuery: query });
      },
      async search(query: string): Promise<void> {
        patchState(store, { searchQuery: query, currentPage: 1 });
        await reload();
      },
      async filterByStatus(value: string): Promise<void> {
        patchState(store, { statusFilter: value, currentPage: 1 });
        await reload();
      },
      async goToPage(n: number): Promise<void> {
        patchState(store, { currentPage: n });
        await reload();
      },
      async nextPage(): Promise<void> {
        const max = store.totalPages();
        patchState(store, (s) => ({ currentPage: Math.min(s.currentPage + 1, max) }));
        await reload();
      },
      async prevPage(): Promise<void> {
        patchState(store, (s) => ({ currentPage: Math.max(s.currentPage - 1, 1) }));
        await reload();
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
      async createPi(input: CreatePiInput): Promise<void> {
        patchState(store, { showCreateModal: false });
        try {
          await piService.create(input);
          toast.success('PI created successfully');
          await reload();
        } catch {
          toast.error('PI creation failed');
        }
      },
      async activate(pi: Pi): Promise<void> {
        try {
          await piService.activate(pi.id);
          toast.success(`${pi.code} activated successfully.`);
          await reload();
        } catch {
          toast.error(`Failed to activate ${pi.code}.`);
        }
      },
      async deactivate(pi: Pi): Promise<void> {
        try {
          await piService.deactivate(pi.id);
          toast.success(`${pi.code} deactivated successfully.`);
          await reload();
        } catch {
          toast.error(`Failed to deactivate ${pi.code}.`);
        }
      },
      async deletePi(pi: Pi): Promise<void> {
        await piService.delete(pi.id);
        toast.success(`${pi.code} deleted successfully.`);
        await reload();
      },
    };
  }),
);
