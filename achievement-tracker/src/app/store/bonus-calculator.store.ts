import { computed, inject } from '@angular/core';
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
import { ToastService } from '@core/services/toast/toast.service';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import type { BonusCalculatorState } from '@core/types/store.types';
import type { IndividualMonthlyScoreItem } from '@core/types/bonus-calculator.types';
import { MONTH_NAMES, MONTH_SHORT_NAMES } from '@core/data/date.data';

function validateMaxPercentOfSalary(value: string): string {
  if (!value) return 'Required';
  const num = Number(value);
  if (Number.isNaN(num) || num < 0.01 || num > 100) return 'Must be between 0.01 and 100';
  return '';
}

export const BonusCalculatorStore = signalStore(
  withState<BonusCalculatorState>({
    bonusPeriodId: null,
    employeeSearch: '',
    selectedMonth: '',
    currentPage: 1,
    selectedEmployee: null,
    isEditingSalary: false,
    salaryEdits: {},
    salaryEditErrors: {},
    savingSalary: false,
  }),
  withComputed((store) => {
    const service = inject(BonusCalculatorService);
    const bonusPeriodService = inject(BonusPeriodService);

    const filteredScores = computed(() => {
      const q = store.employeeSearch().toLowerCase().trim();
      if (!q) return service.scores();
      return service
        .scores()
        .filter(
          (g) =>
            g.primary.employee.fullName.toLowerCase().includes(q) ||
            g.primary.project.name.toLowerCase().includes(q),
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

    return {
      loading: computed(() => service.loading()),
      computing: computed(() => service.computing()),
      lastComputedAt: computed(() => service.lastComputedAt()),
      filteredScores,
      totalPages: computed(() => meta().totalPages),
      totalElements: computed(() => meta().totalElements),
      pageRangeEnd: computed(() => Math.min(store.currentPage() * PAGE_SIZE, meta().totalElements)),
      pageNumbers: computed(() => buildPageNumbers(meta().totalPages, store.currentPage())),
      bonusPeriodOptions: computed(() => [
        { value: '', label: 'All Bonus Periods' },
        ...bonusPeriodService.bonusPeriods().map((p) => ({ value: p.id, label: p.code })),
      ]),
      selectedBonusPeriod,
      piMonthOptions,
      maxPercentOfSalaryMap: computed(() => service.maxPercentOfSalaryMap()),
      maxBonusMap: computed(() => service.earnedBonusMaxBonusMap()),
      modalLoading: computed(() => service.monthlyLoading()),
      monthlyEarnedBonuses: computed(() => service.monthlyEarnedBonuses()),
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
    const toast = inject(ToastService);

    async function reloadScores(): Promise<void> {
      await service.load({
        bonusPeriodId: store.bonusPeriodId(),
        periodMonth: store.selectedMonth() ? Number(store.selectedMonth()) : null,
        search: store.employeeSearch() || null,
        page: store.currentPage(),
      });
    }

    return {
      setEmployeeSearch(query: string): void {
        patchState(store, { employeeSearch: query });
      },
      async searchEmployees(name: string): Promise<void> {
        patchState(store, { employeeSearch: name, currentPage: 1 });
        await reloadScores();
      },
      async initialize(bonusPeriodId: string | null): Promise<void> {
        patchState(store, { bonusPeriodId, selectedMonth: '', currentPage: 1 });
        await Promise.all([reloadScores(), service.loadMaxPercentOfSalaryMap(bonusPeriodId)]);
      },
      async selectBonusPeriod(bonusPeriodId: string): Promise<void> {
        const resolvedId = bonusPeriodId.length > 0 ? bonusPeriodId : null;
        patchState(store, {
          bonusPeriodId: resolvedId,
          selectedMonth: '',
          currentPage: 1,
        });
        await Promise.all([reloadScores(), service.loadMaxPercentOfSalaryMap(resolvedId)]);
      },
      async filterByMonth(month: string): Promise<void> {
        patchState(store, { selectedMonth: month, currentPage: 1 });
        await reloadScores();
      },
      async goToPage(n: number): Promise<void> {
        patchState(store, { currentPage: n });
        await reloadScores();
      },
      async nextPage(): Promise<void> {
        patchState(store, (s) => ({
          currentPage: Math.min(s.currentPage + 1, service.meta().totalPages),
        }));
        await reloadScores();
      },
      async prevPage(): Promise<void> {
        patchState(store, (s) => ({ currentPage: Math.max(s.currentPage - 1, 1) }));
        await reloadScores();
      },
      async computeScores(): Promise<void> {
        const bonusPeriodId = store.bonusPeriodId();
        if (!bonusPeriodId) {
          toast.error('Please select a Bonus Period to compute scores.');
          return;
        }
        await service.compute(bonusPeriodId);
        toast.success('Monthly scores computed successfully.');
        await reloadScores();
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
        await service.loadMonthlyEarnedBonuses({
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
    };
  }),
  withHooks({
    onInit() {
      const bonusPeriodService = inject(BonusPeriodService);
      bonusPeriodService.load();
    },
  }),
);
