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
import { BonusScoresService } from '@core/services/bonus-scores/bonus-scores.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UserService } from '@core/services/user/user.service';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import { ADMIN_ONLY, FINANCE_ONLY, hasRole } from '@helpers/permissions';
import type { BonusCalculatorState } from '@core/types/store.types';
import type { IndividualMonthlyScoreItem, ViewMode } from '@core/types/bonus-calculator.types';
import type { EarnedBonusItem } from '@core/types/bonus-scores.types';
import { MONTH_NAMES, MONTH_SHORT_NAMES } from '@core/data/date.data';
import { buildCapOverrideTableGroups } from '@core/data/bonus-calculator.data';
import { COUNTRY_FILTER_OPTIONS, COUNTRY_FROM_BACKEND } from '@core/data/resource.data';
import { BonusStatus } from '@core/enums/bonus-status.enum';
import { StaffingView } from '@core/enums/staffing-view.enum';

const MAX_SALARY_AMOUNT = 99_999_999;

function validateMaxPercentOfSalary(value: string): string {
  if (!value) return 'Required';
  const num = Number(value);
  if (Number.isNaN(num) || num <= 0) return 'Must be greater than 0';
  if (num > MAX_SALARY_AMOUNT) return 'Amount cannot exceed 99,999,999';
  return '';
}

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
    isEditingSalary: false,
    salaryEdits: {},
    salaryEditErrors: {},
    savingSalary: false,
    maxPercentFilter: 'all',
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
  }),
  withComputed((store) => {
    const service = inject(BonusCalculatorService);
    const bonusPeriodService = inject(BonusPeriodService);
    const bonusScoresService = inject(BonusScoresService);
    const userService = inject(UserService);

    const isFinanceRole = computed(() => hasRole(userService.role(), FINANCE_ONLY));
    const isAdminRole = computed(() => hasRole(userService.role(), ADMIN_ONLY));

    const isFinanceView = computed(
      () => isFinanceRole() || (isAdminRole() && store.viewMode() === 'finance'),
    );

    const hasMissingMaxSalaries = computed(
      () => service.earnedBonusScoreMap().size > service.maxPercentOfSalaryMap().size,
    );

    const filteredScores = computed(() => {
      const q = store.employeeSearch().toLowerCase().trim();
      const maxFilter = store.maxPercentFilter();
      const country = store.countryFilter();
      const maxMap = service.maxPercentOfSalaryMap();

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

      if (maxFilter === 'pending') {
        scores = scores.filter((g) => maxMap.get(g.primary.employee.id) == null);
      } else if (maxFilter === 'filled') {
        scores = scores.filter((g) => maxMap.get(g.primary.employee.id) != null);
      }

      return scores;
    });

    const filteredBonusScores = computed(() => {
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

    const selectedBonusPeriod = computed(
      () => bonusPeriodService.bonusPeriods().find((p) => p.id === store.bonusPeriodId()) ?? null,
    );

    const piMonthOptions = computed(() => {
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

    const filteredMonthlyEarnedBonuses = computed(() => {
      const country = store.countryFilter();
      const items = service.monthlyEarnedBonuses();
      if (!country) return items;
      return items.filter(
        (item) => (COUNTRY_FROM_BACKEND[item.employee.country] ?? '') === country,
      );
    });

    const monthlyEarnedBonusGroups = computed(() =>
      buildCapOverrideTableGroups(filteredMonthlyEarnedBonuses()),
    );

    const activeMeta = computed(() => {
      if (isFinanceView()) return meta();
      const view = store.staffingView();
      if (view === StaffingView.BonusScores) return bonusScoresService.bonusesMeta();
      if (view === StaffingView.Bonuses) return service.monthlyEarnedBonusesMeta();
      return meta();
    });

    return {
      loading: computed(() => service.loading()),
      computing: computed(() => service.computing()),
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
      piMonthOptions,
      isFinanceView,
      maxPercentOfSalaryMap: computed(() => service.maxPercentOfSalaryMap()),
      hasMissingMaxSalaries,
      maxBonusMap: computed(() => service.earnedBonusMaxBonusMap()),
      monthlyEarnedBonusesLoading: computed(() => service.monthlyLoading()),
      monthlyEarnedBonuses: computed(() => service.monthlyEarnedBonuses()),

      paginatedMonthlyEarnedBonusGroups: monthlyEarnedBonusGroups,
      modalLoading: computed(() => service.selectedEmployeeMonthlyLoading()),
      selectedEmployeeMonthlyBonuses: computed(() => service.selectedEmployeeMonthlyBonuses()),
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

    function isFinanceView(): boolean {
      const isFinanceRole = hasRole(userService.role(), FINANCE_ONLY);
      const isAdminRole = hasRole(userService.role(), ADMIN_ONLY);
      return isFinanceRole || (isAdminRole && store.viewMode() === 'finance');
    }

    async function reloadScores(): Promise<void> {
      await service.load({
        bonusPeriodId: store.bonusPeriodId(),
        periodMonth: store.selectedMonth() ? Number(store.selectedMonth()) : null,
        search: store.employeeSearch() || null,
        page: store.currentPage(),
        pageSize: store.pageSize(),
      });
    }

    async function reloadBonusScores(): Promise<void> {
      await bonusScoresService.loadEarnedBonuses({
        bonusPeriodId: store.bonusPeriodId(),
        search: store.employeeSearch() || null,
        page: store.currentPage(),
        pageSize: store.pageSize(),
      });
    }

    async function reloadMonthlyEarnedBonuses(): Promise<void> {
      await service.loadMonthlyEarnedBonuses({
        bonusPeriodId: store.bonusPeriodId(),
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
      const bonusPeriodId = store.bonusPeriodId();
      if (isFinanceView()) {
        await Promise.all([reloadScores(), service.loadMaxPercentOfSalaryMap(bonusPeriodId)]);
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
        await Promise.all([reloadScores(), service.loadMaxPercentOfSalaryMap(bonusPeriodId)]);
        return;
      }
      if (bonusPeriodId) {
        await reloadMonthlyEarnedBonuses();
      }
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
      setMaxPercentFilter(filter: 'all' | 'pending' | 'filled'): void {
        patchState(store, { maxPercentFilter: filter });
      },
      setCountryFilter(countryFilter: string): void {
        patchState(store, { countryFilter });
      },
      async searchEmployees(name: string): Promise<void> {
        patchState(store, { employeeSearch: name, currentPage: 1 });
        await reloadScores();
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
        await reloadScores();
      },
      async goToPage(n: number): Promise<void> {
        patchState(store, { currentPage: n });
        await reloadActive();
      },
      async nextPage(): Promise<void> {
        patchState(store, (s) => ({
          currentPage: Math.min(s.currentPage + 1, store.totalPages()),
        }));
        await reloadActive();
      },
      async prevPage(): Promise<void> {
        patchState(store, (s) => ({ currentPage: Math.max(s.currentPage - 1, 1) }));
        await reloadActive();
      },
      async setPageSize(size: number): Promise<void> {
        patchState(store, { pageSize: size, currentPage: 1 });
        await reloadActive();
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
          isEditingSalary: false,
          salaryEdits: {},
          salaryEditErrors: {},
        });
        await service.compute(bonusPeriodId);
        await loadForActiveView();
        toast.success('Monthly scores computed successfully.');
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
      enterEditSalary(): void {
        const maxPercentOfSalaryMap = service.maxPercentOfSalaryMap();
        const edits: Record<string, string> = {};
        for (const group of service.scores()) {
          const employeeId = group.primary.employee.id;
          const existing = maxPercentOfSalaryMap.get(employeeId);
          edits[employeeId] = existing != null ? String(existing) : '';
        }
        patchState(store, { isEditingSalary: true, salaryEdits: edits, salaryEditErrors: {} });
      },
      cancelEditSalary(): void {
        patchState(store, { isEditingSalary: false, salaryEdits: {}, salaryEditErrors: {} });
      },
      onSalaryEdit(employeeId: string, value: string): void {
        const error = validateMaxPercentOfSalary(value);
        patchState(store, (s) => ({
          salaryEdits: { ...s.salaryEdits, [employeeId]: value },
          salaryEditErrors: { ...s.salaryEditErrors, [employeeId]: error },
        }));
      },
      async saveSalaryEdits(): Promise<void> {
        const bonusPeriodId = store.bonusPeriodId();
        if (!bonusPeriodId) return;

        const errors = store.salaryEditErrors();
        if (Object.values(errors).some(Boolean)) {
          toast.error('Please fix the highlighted errors before saving.');
          return;
        }

        const entries = Object.entries(store.salaryEdits())
          .filter(([, value]) => value !== '')
          .map(([employeeId, value]) => ({ employeeId, maxPercentOfSalary: Number(value) }));

        if (entries.length === 0) {
          patchState(store, { isEditingSalary: false, salaryEdits: {}, salaryEditErrors: {} });
          return;
        }

        patchState(store, { savingSalary: true });
        try {
          await service.updateMaxPercentOfSalary(bonusPeriodId, entries);
          toast.success('Max % of Salary updated successfully.');
          patchState(store, { isEditingSalary: false, salaryEdits: {}, salaryEditErrors: {} });
        } finally {
          patchState(store, { savingSalary: false });
        }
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
