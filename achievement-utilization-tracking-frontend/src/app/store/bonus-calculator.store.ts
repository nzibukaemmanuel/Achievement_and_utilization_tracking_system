import { computed, effect, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { BonusCalculatorService } from '@core/services/bonus-calculator/bonus-calculator.service';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { BonusCalculationStatusService } from '@core/services/bonus-calculation-status/bonus-calculation-status.service';
import { BonusScoresService } from '@core/services/bonus-scores/bonus-scores.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UserService } from '@core/services/user/user.service';
import type { BonusCalculatorUrlFilters } from '@helpers/bonus-calculator-url.utils';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import { ADMIN_ONLY, FINANCE_ONLY, hasRole } from '@helpers/permissions';
import type { BonusCalculatorState } from '@core/types/store.types';
import type { IndividualMonthlyScoreItem, ViewMode } from '@core/types/bonus-calculator.types';
import { BonusScoresExportService } from '@core/services/bonus-scores/bonus-scores-export.service';
import type { BonusScoresExportFormat, EarnedBonusItem } from '@core/types/bonus-scores.types';
import { buildBonusScoresExportPayload } from '@core/data/bonus-scores-export.data';
import { filterEarnedBonuses } from '@helpers/bonus-scores-filter.utils';
import { formatSkipCounts } from '@helpers/bonus-skips.utils';
import { MONTH_NAMES, MONTH_SHORT_NAMES } from '@core/data/date.data';
import { buildCapOverrideTableGroups } from '@core/data/bonus-calculator.data';
import { COUNTRY_FILTER_OPTIONS, COUNTRY_FROM_BACKEND } from '@core/data/resource.data';
import { BonusStatus } from '@core/enums/bonus-status.enum';
import {
  isCalculationOutdated,
  outdatedBannerMessage,
  outdatedExportWarning,
} from '@core/data/bonus-calculation-status.data';
import { StaffingView } from '@core/enums/staffing-view.enum';

function validateCapOverride(value: string): string {
  if (!value) return 'Required';
  const num = Number(value);
  if (Number.isNaN(num) || num <= 0) return 'Must be greater than 0';
  return '';
}

export const BonusCalculatorStore = signalStore(
  withState<BonusCalculatorState>({
    bonusPeriodId: null,
    viewMode: 'staffing',
    employeeSearch: '',
    selectedMonth: '',
    currentPage: 1,
    pageSize: PAGE_SIZE,
    selectedEmployee: null,
    countryFilter: '',
    staffingView: StaffingView.Bonuses,
    isEditingCap: false,
    capEdits: {},
    capEditErrors: {},
    savingCap: false,
    finalizingBonusPeriod: false,
    finalizingCaps: false,
    isConfirmingFinalizeBonusPeriod: false,
    isConfirmingFinalizeCaps: false,
    finalizedByName: null,
    finalizedAt: null,
    exportingBonusScores: false,
  }),
  withComputed((store) => {
    const service = inject(BonusCalculatorService);
    const bonusPeriodService = inject(BonusPeriodService);
    const bonusScoresService = inject(BonusScoresService);
    const calculationStatusService = inject(BonusCalculationStatusService);
    const userService = inject(UserService);

    const isFinanceRole = computed(() => hasRole(userService.role(), FINANCE_ONLY));
    const isAdminRole = computed(() => hasRole(userService.role(), ADMIN_ONLY));

    const isFinanceView = computed(
      () => isFinanceRole() || (isAdminRole() && store.viewMode() === 'finance'),
    );

    /** The API has no country filter, so with one set every page is loaded and paged here. */
    const isCountryPagedScores = computed(
      () =>
        store.countryFilter() !== '' &&
        (isFinanceView() || store.staffingView() === StaffingView.Scores),
    );
    const isCountryPagedBonusScores = computed(
      () =>
        store.countryFilter() !== '' &&
        !isFinanceView() &&
        store.staffingView() === StaffingView.BonusScores,
    );
    const pageOf = <T>(items: T[]): T[] => {
      const start = (store.currentPage() - 1) * store.pageSize();
      return items.slice(start, start + store.pageSize());
    };

    const allFilteredScores = computed(() => {
      const q = store.employeeSearch().toLowerCase().trim();
      const country = store.countryFilter();

      let scores = service.scores();

      if (q) {
        scores = scores.filter(
          (g) =>
            g.primary.employee.fullName.toLowerCase().includes(q) ||
            g.primary.project.name.toLowerCase().includes(q),
        );
      }

      if (country) {
        scores = scores.filter(
          (g) => (COUNTRY_FROM_BACKEND[g.primary.employee.country] ?? '') === country,
        );
      }

      return scores;
    });

    const filteredScores = computed(() =>
      isCountryPagedScores() ? pageOf(allFilteredScores()) : allFilteredScores(),
    );

    const allFilteredBonusScores = computed(() => {
      const q = store.employeeSearch().toLowerCase().trim();
      const country = store.countryFilter();
      let bonuses = bonusScoresService.bonuses();
      if (country) {
        bonuses = bonuses.filter(
          (b) => (COUNTRY_FROM_BACKEND[b.employee.country] ?? '') === country,
        );
      }
      if (!q) return bonuses;
      const projectMap = bonusScoresService.projectMap();
      return bonuses.filter(
        (b) =>
          b.employee.fullName.toLowerCase().includes(q) ||
          (projectMap.get(b.employee.id) ?? '').toLowerCase().includes(q),
      );
    });

    const filteredBonusScores = computed(() =>
      isCountryPagedBonusScores() ? pageOf(allFilteredBonusScores()) : allFilteredBonusScores(),
    );

    const clientPagedMeta = (total: number) => ({
      currentPage: store.currentPage() - 1,
      totalElements: total,
      totalPages: Math.max(1, Math.ceil(total / store.pageSize())),
    });

    const selectedBonusPeriod = computed(
      () => bonusPeriodService.bonusPeriods().find((p) => p.id === store.bonusPeriodId()) ?? null,
    );

    /** The months of the selected bonus period's own start and end dates, not its linked PI's. */
    const bonusMonthOptions = computed(() => {
      const bp = selectedBonusPeriod();
      if (!bp) return [{ value: '', label: 'All Months' }];
      const start = new Date(bp.startDate);
      const end = new Date(bp.endDate ?? new Date().toISOString().split('T')[0]);
      const options: { value: string; label: string }[] = [{ value: '', label: 'All Months' }];
      const cur = new Date(start.getFullYear(), start.getMonth(), 1);
      const endMonth = new Date(end.getFullYear(), end.getMonth(), 1);
      while (cur <= endMonth) {
        options.push({ value: String(cur.getMonth() + 1), label: MONTH_NAMES[cur.getMonth()] });
        cur.setMonth(cur.getMonth() + 1);
      }
      return options;
    });

    const meta = computed(() => service.meta());

    /**
     * The API cannot search monthly earned bonuses by name or filter them by country, so while
     * either is set on the Bonuses view every page is loaded and the filtering and pagination
     * happen here.
     */
    const isSearchingMonthlyBonuses = computed(
      () =>
        !isFinanceView() &&
        store.staffingView() === StaffingView.Bonuses &&
        (store.employeeSearch().trim() !== '' || store.countryFilter() !== ''),
    );

    const filteredMonthlyEarnedBonuses = computed(() => {
      const country = store.countryFilter();
      const q = store.employeeSearch().toLowerCase().trim();
      let items = service.monthlyEarnedBonuses();
      if (country) {
        items = items.filter(
          (item) => (COUNTRY_FROM_BACKEND[item.employee.country] ?? '') === country,
        );
      }
      if (q) {
        items = items.filter((item) => item.employee.fullName.toLowerCase().includes(q));
      }
      return items;
    });

    const monthlyEarnedBonusGroups = computed(() =>
      buildCapOverrideTableGroups(filteredMonthlyEarnedBonuses()),
    );

    const searchedMonthlyBonusPages = computed(() =>
      Math.max(1, Math.ceil(monthlyEarnedBonusGroups().length / store.pageSize())),
    );

    const paginatedMonthlyEarnedBonusGroups = computed(() => {
      const groups = monthlyEarnedBonusGroups();
      if (!isSearchingMonthlyBonuses()) return groups;
      const start = (store.currentPage() - 1) * store.pageSize();
      return groups.slice(start, start + store.pageSize());
    });

    const activeMeta = computed(() => {
      if (isCountryPagedScores()) return clientPagedMeta(allFilteredScores().length);
      if (isCountryPagedBonusScores()) return clientPagedMeta(allFilteredBonusScores().length);
      if (isFinanceView()) return meta();
      if (isSearchingMonthlyBonuses()) {
        return {
          ...service.monthlyEarnedBonusesMeta(),
          totalElements: monthlyEarnedBonusGroups().length,
          totalPages: searchedMonthlyBonusPages(),
        };
      }
      const view = store.staffingView();
      if (view === StaffingView.BonusScores) return bonusScoresService.bonusesMeta();
      if (view === StaffingView.Bonuses) return service.monthlyEarnedBonusesMeta();
      return meta();
    });

    return {
      loading: computed(() => service.loading()),
      computing: computed(() => service.computing()),
      skipCount: computed(() => service.skipCount()),
      skipTotal: computed(() => service.skipTotal()),
      skipSummary: computed(() => formatSkipCounts(service.skipTotal(), service.skipCount())),
      lastComputedAt: computed(() => service.lastComputedAt()),
      filteredScores,
      totalPages: computed(() => activeMeta().totalPages),
      totalElements: computed(() => activeMeta().totalElements),
      pageRangeEnd: computed(() =>
        Math.min(store.currentPage() * store.pageSize(), activeMeta().totalElements),
      ),
      pageNumbers: computed(() => buildPageNumbers(activeMeta().totalPages, store.currentPage())),
      bonusPeriodOptions: computed(() => [
        { value: '', label: 'All Bonus Periods' },
        ...bonusPeriodService.bonusPeriods().map((p) => ({ value: p.id, label: p.code })),
      ]),
      countryFilterOptions: computed(() => COUNTRY_FILTER_OPTIONS),
      selectedBonusPeriod,
      bonusMonthOptions,
      isFinanceView,
      maxBonusMap: computed(() => service.earnedBonusMaxBonusMap()),
      monthlyEarnedBonusesLoading: computed(() => service.monthlyLoading()),
      monthlyEarnedBonuses: computed(() => service.monthlyEarnedBonuses()),

      paginatedMonthlyEarnedBonusGroups,
      modalLoading: computed(() => service.selectedEmployeeMonthlyLoading()),
      selectedEmployeeMonthlyBonuses: computed(() => service.selectedEmployeeMonthlyBonuses()),
      calculationStatus: computed(() => calculationStatusService.status()),
      /** True when the displayed results are not from the latest calculation attempt. */
      isResultsOutdated: computed(() => isCalculationOutdated(calculationStatusService.status())),
      outdatedMessage: computed(() => {
        const status = calculationStatusService.status();
        return isCalculationOutdated(status) ? outdatedBannerMessage(status) : '';
      }),
      /** The warning a payroll download carries, or null when its results are current. */
      exportWarning: computed(() => {
        const status = calculationStatusService.status();
        return isCalculationOutdated(status) ? outdatedExportWarning(status) : null;
      }),
      bonusScoresLoading: computed(() => bonusScoresService.bonusesLoading()),
      filteredBonusScores,
      bonusScoresProjectMap: computed(() => bonusScoresService.projectMap()),
      bonusScoresSeniorityMap: computed(() => bonusScoresService.seniorityMap()),
      bonusPeriodLabel: computed(() => {
        const bp = selectedBonusPeriod();
        if (!bp) return null;
        const startMonth = MONTH_SHORT_NAMES[new Date(bp.startDate).getMonth()];
        const endDate = bp.endDate ? new Date(bp.endDate) : null;
        const endMonth = endDate ? MONTH_SHORT_NAMES[endDate.getMonth()] : null;
        const range = endMonth ? `${startMonth}–${endMonth}` : startMonth;
        return `${bp.code} (${range})`;
      }),
    };
  }),
  withMethods((store) => {
    const service = inject(BonusCalculatorService);
    const bonusPeriodService = inject(BonusPeriodService);
    const bonusScoresService = inject(BonusScoresService);
    const toast = inject(ToastService);
    const userService = inject(UserService);
    const calculationStatusService = inject(BonusCalculationStatusService);
    const exportService = inject(BonusScoresExportService);

    function isFinanceView(): boolean {
      const isFinanceRole = hasRole(userService.role(), FINANCE_ONLY);
      const isAdminRole = hasRole(userService.role(), ADMIN_ONLY);
      return isFinanceRole || (isAdminRole && store.viewMode() === 'finance');
    }

    function isSearchingMonthly(): boolean {
      return (
        !isFinanceView() &&
        store.staffingView() === StaffingView.Bonuses &&
        (store.employeeSearch().trim() !== '' || store.countryFilter() !== '')
      );
    }

    /**
     * What the active view's full list is loaded for, or null when it is paged by the server.
     * The full list is loaded while searching monthly earned bonuses, or when a country is set
     * (the API has neither filter).
     */
    function clientPagedKey(): string | null {
      const bp = store.bonusPeriodId();
      const month = store.selectedMonth();
      const search = store.employeeSearch();
      const country = store.countryFilter() !== '';
      if (isFinanceView() || store.staffingView() === StaffingView.Scores) {
        return country ? `scores|${bp}|${month}|${search}` : null;
      }
      if (store.staffingView() === StaffingView.BonusScores) {
        return country ? `bonus-scores|${bp}|${search}` : null;
      }
      return isSearchingMonthly() ? `monthly|${bp}|${month}` : null;
    }

    /** The key the full list of the active view was last loaded for. */
    let allLoadedFor: string | null = null;
    const isFullListLoaded = (): boolean => {
      const key = clientPagedKey();
      return key !== null && allLoadedFor === key;
    };

    /** Paging a full list is done in the browser, so nothing to fetch. */
    async function reloadPage(): Promise<void> {
      if (isFullListLoaded()) return;
      await reloadActive();
    }

    async function reloadScores(): Promise<void> {
      const params = {
        bonusPeriodId: store.bonusPeriodId(),
        periodMonth: store.selectedMonth() ? Number(store.selectedMonth()) : null,
        search: store.employeeSearch() || null,
      };
      if (store.countryFilter() !== '') {
        await service.loadAll(params);
        allLoadedFor = clientPagedKey();
        return;
      }
      allLoadedFor = null;
      await service.load({ ...params, page: store.currentPage(), pageSize: store.pageSize() });
    }

    async function reloadBonusScores(): Promise<void> {
      const params = {
        bonusPeriodId: store.bonusPeriodId(),
        search: store.employeeSearch() || null,
      };
      if (store.countryFilter() !== '') {
        await bonusScoresService.loadAllEarnedBonuses(params);
        allLoadedFor = clientPagedKey();
        return;
      }
      allLoadedFor = null;
      await bonusScoresService.loadEarnedBonuses({
        ...params,
        page: store.currentPage(),
        pageSize: store.pageSize(),
      });
    }

    async function reloadMonthlyEarnedBonuses(): Promise<void> {
      if (isSearchingMonthly()) {
        await service.loadAllMonthlyEarnedBonuses({
          bonusPeriodId: store.bonusPeriodId(),
          periodMonth: store.selectedMonth() ? Number(store.selectedMonth()) : null,
        });
        allLoadedFor = clientPagedKey();
        return;
      }
      allLoadedFor = null;
      await service.loadMonthlyEarnedBonuses({
        bonusPeriodId: store.bonusPeriodId(),
        periodMonth: store.selectedMonth() ? Number(store.selectedMonth()) : null,
        page: store.currentPage(),
        pageSize: store.pageSize(),
      });
    }

    async function reloadActive(): Promise<void> {
      if (isFinanceView()) {
        await reloadScores();
        return;
      }
      const view = store.staffingView();
      if (view === StaffingView.BonusScores) await reloadBonusScores();
      else if (view === StaffingView.Scores) await reloadScores();
      else if (view === StaffingView.Bonuses) await reloadMonthlyEarnedBonuses();
    }

    async function loadForActiveView(): Promise<void> {
      await Promise.all([
        loadActiveViewData(),
        service.loadSkips(store.bonusPeriodId()),
        calculationStatusService.load(store.bonusPeriodId()),
      ]);
    }

    async function loadActiveViewData(): Promise<void> {
      const bonusPeriodId = store.bonusPeriodId();
      if (isFinanceView()) {
        await Promise.all([reloadScores(), service.loadEarnedBonusMaps(bonusPeriodId)]);
        return;
      }
      const view = store.staffingView();
      if (view === StaffingView.BonusScores) {
        await Promise.all([
          reloadBonusScores(),
          bonusScoresService.loadEnrichmentData(bonusPeriodId),
        ]);
        return;
      }
      if (view === StaffingView.Scores) {
        await Promise.all([reloadScores(), service.loadEarnedBonusMaps(bonusPeriodId)]);
        return;
      }
      await reloadMonthlyEarnedBonuses();
    }

    const finalizeCaps = async (): Promise<void> => {
      const bonusPeriod = store.selectedBonusPeriod();
      patchState(store, { isConfirmingFinalizeCaps: false });
      if (!bonusPeriod) return;
      if (bonusPeriod.status !== BonusStatus.Computing) {
        toast.error('Only a utilization period in Computing status can have caps finalized.');
        return;
      }
      patchState(store, { finalizingCaps: true });
      try {
        await bonusPeriodService.finalizeStaffingCaps(bonusPeriod.id);
        toast.success(`${bonusPeriod.code} caps finalized. Pending finance review.`);
      } finally {
        patchState(store, { finalizingCaps: false });
      }
    };

    return {
      setViewMode(view: ViewMode): void {
        patchState(store, { viewMode: view });
      },
      setEmployeeSearch(query: string): void {
        patchState(store, { employeeSearch: query });
      },
      async setCountryFilter(countryFilter: string): Promise<void> {
        patchState(store, { countryFilter, currentPage: 1 });
        if (isFullListLoaded()) return;
        await reloadActive();
      },
      async searchEmployees(name: string): Promise<void> {
        patchState(store, { employeeSearch: name, currentPage: 1 });
        // The full list is already loaded, so narrowing the search needs no new request.
        if (isFullListLoaded()) return;
        await reloadActive();
      },
      async initialize(bonusPeriodId: string | null): Promise<void> {
        patchState(store, {
          bonusPeriodId,
          selectedMonth: '',
          currentPage: 1,
          isEditingCap: false,
          capEdits: {},
          capEditErrors: {},
        });
        await loadForActiveView();
      },
      /**
       * Opens the page with no period and loads nothing, so it shows the empty state. Used when
       * there is no period to open by default; picking a period then loads it as usual.
       */
      async initializeWithoutPeriod(): Promise<void> {
        patchState(store, {
          bonusPeriodId: null,
          selectedMonth: '',
          currentPage: 1,
          isEditingCap: false,
          capEdits: {},
          capEditErrors: {},
        });
        await calculationStatusService.load(null);
      },
      /** Like initialize(), but starts from the selections restored from the URL. */
      async initializeWithFilters(
        bonusPeriodId: string | null,
        filters: Partial<BonusCalculatorUrlFilters>,
      ): Promise<void> {
        patchState(store, {
          ...filters,
          bonusPeriodId,
          isEditingCap: false,
          capEdits: {},
          capEditErrors: {},
        });
        await loadForActiveView();
      },
      async selectBonusPeriod(bonusPeriodId: string): Promise<void> {
        const resolvedId = bonusPeriodId.length > 0 ? bonusPeriodId : null;
        patchState(store, {
          bonusPeriodId: resolvedId,
          selectedMonth: '',
          currentPage: 1,
          isEditingCap: false,
          capEdits: {},
          capEditErrors: {},
          countryFilter: '',
        });
        await loadForActiveView();
      },
      async filterByMonth(month: string): Promise<void> {
        patchState(store, { selectedMonth: month, currentPage: 1 });
        await reloadActive();
      },
      /** Resets the search, month and country filters in one reload. */
      async clearFilters(): Promise<void> {
        patchState(store, {
          employeeSearch: '',
          selectedMonth: '',
          countryFilter: '',
          currentPage: 1,
        });
        await reloadActive();
      },
      async goToPage(n: number): Promise<void> {
        patchState(store, { currentPage: n });
        await reloadPage();
      },
      async nextPage(): Promise<void> {
        patchState(store, (s) => ({
          currentPage: Math.min(s.currentPage + 1, store.totalPages()),
        }));
        await reloadPage();
      },
      async prevPage(): Promise<void> {
        patchState(store, (s) => ({ currentPage: Math.max(s.currentPage - 1, 1) }));
        await reloadPage();
      },
      async setPageSize(size: number): Promise<void> {
        patchState(store, { pageSize: size, currentPage: 1 });
        await reloadPage();
      },
      async computeScores(): Promise<void> {
        const bonusPeriodId = store.bonusPeriodId();
        if (!bonusPeriodId) {
          toast.error('Please select a Bonus Period to compute scores.');
          return;
        }
        patchState(store, {
          isEditingCap: false,
          capEdits: {},
          capEditErrors: {},
        });
        await service.compute(bonusPeriodId);
        await loadForActiveView();
        const total = service.skipTotal();
        if (total > 0) {
          // The page groups months per employee and project, so the backend total can be larger.
          toast.info(
            `Monthly scores computed. ${formatSkipCounts(total, service.skipCount())}. Click "View skipped" to see why.`,
          );
        } else {
          toast.success('Monthly scores computed successfully.');
        }
      },
      /**
       * Exports the bonus scores the selected period, search and country select, across every page
       * rather than only the one on screen, together with the calculation's warnings.
       */
      async exportBonusScores(format: BonusScoresExportFormat): Promise<void> {
        if (store.exportingBonusScores()) return;
        patchState(store, { exportingBonusScores: true });
        try {
          const bonusPeriodId = store.bonusPeriodId();
          const filters = {
            project: '',
            country: store.countryFilter(),
            search: store.employeeSearch(),
          };
          const [allBonuses, skips] = await Promise.all([
            bonusScoresService.fetchAllEarnedBonuses(bonusPeriodId),
            bonusScoresService.fetchComputeSkips(bonusPeriodId),
          ]);
          const projectMap = bonusScoresService.projectMap();
          const bonuses = filterEarnedBonuses(allBonuses, filters, projectMap);
          if (bonuses.length === 0) {
            toast.error('There are no bonus scores to export.');
            return;
          }
          await exportService.export(
            buildBonusScoresExportPayload({
              periodCode: store.selectedBonusPeriod()?.code ?? '',
              periodLabel: store.bonusPeriodLabel() ?? '',
              bonuses,
              skips,
              projectMap,
              seniorityMap: bonusScoresService.seniorityMap(),
              filters,
              generatedAt: new Date().toLocaleString(),
            }),
            format,
          );
          toast.success(`Bonus scores exported as ${format === 'excel' ? 'Excel' : 'PDF'}.`);
        } catch {
          toast.error('Failed to export bonus scores. Please try again.');
        } finally {
          patchState(store, { exportingBonusScores: false });
        }
      },
      async selectEmployee(item: IndividualMonthlyScoreItem): Promise<void> {
        const score = service.earnedBonusScoreMap().get(item.employee.id) ?? item.score;
        patchState(store, {
          selectedEmployee: {
            id: item.employee.id,
            fullName: item.employee.fullName,
            seniorityLevel: item.seniorityLevel,
            score,
          },
        });
        await service.loadSelectedEmployeeMonthlyBonuses({
          employeeId: item.employee.id,
          bonusPeriodId: store.bonusPeriodId(),
        });
      },
      async selectBonusScoreEmployee(item: EarnedBonusItem): Promise<void> {
        const seniorityLevel = bonusScoresService.seniorityMap().get(item.employee.id) ?? '—';
        patchState(store, {
          selectedEmployee: {
            id: item.employee.id,
            fullName: item.employee.fullName,
            seniorityLevel,
            score: item.score,
          },
        });
        await service.loadSelectedEmployeeMonthlyBonuses({
          employeeId: item.employee.id,
          bonusPeriodId: store.bonusPeriodId(),
        });
      },
      closeModal(): void {
        patchState(store, { selectedEmployee: null });
      },

      enterEditCap(): void {
        if (!store.bonusPeriodId()) return;
        const edits: Record<string, string> = {};
        const errors: Record<string, string> = {};
        for (const meb of service.monthlyEarnedBonuses()) {
          edits[meb.id] = String(meb.maxBonus);
          errors[meb.id] = '';
        }
        patchState(store, { isEditingCap: true, capEdits: edits, capEditErrors: errors });
      },

      cancelEditCap(): void {
        patchState(store, { isEditingCap: false, capEdits: {}, capEditErrors: {} });
      },

      async setStaffingView(view: StaffingView): Promise<void> {
        if (view !== StaffingView.Bonuses && store.isEditingCap()) {
          patchState(store, { isEditingCap: false, capEdits: {}, capEditErrors: {} });
        }
        patchState(store, { staffingView: view, currentPage: 1 });
        await loadForActiveView();
      },

      onCapEdit(mebId: string, value: string): void {
        const error = validateCapOverride(value);
        patchState(store, (s) => ({
          capEdits: { ...s.capEdits, [mebId]: value },
          capEditErrors: { ...s.capEditErrors, [mebId]: error },
        }));
      },

      async saveCapEdits(): Promise<void> {
        const bonusPeriodId = store.bonusPeriodId();
        if (!bonusPeriodId) return;

        const errors = store.capEditErrors();
        if (Object.values(errors).some(Boolean)) {
          toast.error('Please fix the highlighted errors before saving.');
          return;
        }

        const allItems = service.monthlyEarnedBonuses();
        const entries = allItems
          .filter((meb) => {
            const edited = store.capEdits()[meb.id];
            return edited !== '' && Number(edited) !== meb.maxBonus;
          })
          .map((meb) => ({ mebId: meb.id, newMaxBonus: Number(store.capEdits()[meb.id]) }));

        if (entries.length === 0) {
          patchState(store, { isEditingCap: false, capEdits: {}, capEditErrors: {} });
          return;
        }

        patchState(store, { savingCap: true });
        try {
          await service.overrideBonusCap(bonusPeriodId, entries);
          toast.success('Bonus cap overridden successfully.');
          patchState(store, { isEditingCap: false, capEdits: {}, capEditErrors: {} });
          await Promise.all([reloadScores(), reloadMonthlyEarnedBonuses()]);
        } finally {
          patchState(store, { savingCap: false });
        }
      },

      finalizeCaps,

      openFinalizeCapsConfirm(): void {
        patchState(store, { isConfirmingFinalizeCaps: true });
      },

      cancelFinalizeCapsConfirm(): void {
        patchState(store, { isConfirmingFinalizeCaps: false });
      },

      openFinalizeBonusPeriodConfirm(): void {
        patchState(store, { isConfirmingFinalizeBonusPeriod: true });
      },

      cancelFinalizeBonusPeriodConfirm(): void {
        patchState(store, { isConfirmingFinalizeBonusPeriod: false });
      },

      async finalizeBonusPeriod(): Promise<void> {
        const bonusPeriod = store.selectedBonusPeriod();
        patchState(store, { isConfirmingFinalizeBonusPeriod: false });
        if (!bonusPeriod) return;
        if (bonusPeriod.status !== BonusStatus.FinanceReview) {
          toast.error(
            'Finance approval can only be submitted for periods in Finance Review status.',
          );
          return;
        }
        patchState(store, { finalizingBonusPeriod: true });
        try {
          await bonusPeriodService.submitFinanceApproval(bonusPeriod.id);
          toast.success(`${bonusPeriod.code} approved. Period is now finalized.`);
        } finally {
          patchState(store, { finalizingBonusPeriod: false });
        }
      },
    };
  }),
  withHooks((store) => ({
    onInit() {
      const bonusPeriodService = inject(BonusPeriodService);
      bonusPeriodService.loadIfNeeded();

      effect(() => {
        const bonusPeriod = store.selectedBonusPeriod();
        if (bonusPeriod?.status !== BonusStatus.Finalized || !store.isFinanceView()) {
          patchState(store, { finalizedByName: null, finalizedAt: null });
          return;
        }
        void bonusPeriodService.getFinanceApprovalLog(bonusPeriod.id).then((entry) => {
          patchState(store, {
            finalizedByName: entry?.actor?.fullName ?? null,
            finalizedAt: entry?.performedAt ?? null,
          });
        });
      });
    },
  })),
);
