import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { CardComponent } from '@shared/ui-kit/card/card.component';
import { DashboardStore } from '@store/dashboard.store';
import { UserService } from '@core/services/user/user.service';
import { UserRole } from '@core/enums/user-role.enum';
import type { BonusExpenditureDetail } from '@core/types/dashboard.types';
import type { GroupedDynamicDetail } from '@core/types/table.types';
import type { FilterOption } from '@core/types/filter-option.types';
import {
  SENIORITY_BADGE_CONFIG,
  formatPiMonthRange,
  BASE_BADGE_CLASSES,
  BONUS_VIEW_MODES,
} from '@core/data/dashboard.data';

@Component({
  selector: 'auts-bonus-expenditure-tab',
  imports: [
    DropdownFilterComponent,
    TableComponent,
    SpinnerComponent,
    ButtonComponent,
    IconComponent,
    CardComponent,
  ],
  templateUrl: './bonus-expenditure-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusExpenditureTabComponent {
  protected readonly store = inject(DashboardStore);
  private readonly _userService = inject(UserService);

  /** Delivery Coach gets a direct PI filter in place of the BP filter (which then resolves to a PI internally for everyone else). */
  protected readonly canFilterByPi = computed(
    () => this._userService.role() === UserRole.DeliveryCoach,
  );

  protected readonly selectedPi = signal('');

  constructor() {
    const saved = localStorage.getItem('dashboard_bonus_bp');
    if (saved) this.store.setBonusPeriod(saved);

    effect(() => localStorage.setItem('dashboard_bonus_bp', this.store.selectedBonusPeriod()));

    const savedPi = localStorage.getItem('dashboard_bonus_pi');
    if (savedPi) this.selectedPi.set(savedPi);

    effect(() => localStorage.setItem('dashboard_bonus_pi', this.selectedPi()));

    // Defaults the BP filter to the just-ended Bonus Period, once resolved,
    // unless the user already has a persisted selection.
    effect(() => {
      if (this.canFilterByPi()) return;
      const periods = this.store.allBonusPeriods();
      if (periods.length) {
        const activeId = this.store.justEndedBonusPeriodId();
        const active = (activeId ? periods.find((bp) => bp.id === activeId) : null) ?? periods[0];
        if (active && !this.store.selectedBonusPeriod()) void this.store.setBonusPeriod(active.id);
      }
    });

    // Defaults the PI filter to the current active PI, once resolved, unless
    // the user already has a persisted selection.
    effect(() => {
      if (!this.canFilterByPi()) return;
      const activeId = this.store.activePiId();
      if (activeId && !this.selectedPi()) this.selectedPi.set(activeId);
    });

    effect(() => {
      if (!this.canFilterByPi()) return;
      this.store.setBonusPiDirect(this.selectedPi() || null);
    });

    effect(() => {
      const filterId = this.bonusExpenditureFilterId();
      const country = this.store.selectedBonusCountry();
      if (filterId) this.store.loadBonusExpenditure(filterId, country || null);
    });
  }

  /** The id actually sent to the bonusExpenditureReport query: a real PI id for Delivery Coach's direct PI selection, or the selected Bonus Period's own id for everyone else — the backend's `piPeriodId` filter is actually keyed by the Bonus Period's id under the hood, not the linked PI period's id. */
  protected readonly bonusExpenditureFilterId = computed(() =>
    this.canFilterByPi() ? this.store.selectedBonusPiPeriod() : this.store.selectedBonusPeriod(),
  );

  protected readonly bonusPeriodOptions = computed((): FilterOption[] => [
    { value: '', label: 'Filter by BP' },
    ...this.store.allBonusPeriods().map((bp) => ({
      value: bp.id,
      label: `${bp.code} (${formatPiMonthRange(bp.startDate, bp.endDate)})`,
    })),
  ]);

  protected readonly piOptions = computed((): FilterOption[] => [
    { value: '', label: 'Filter by PI' },
    ...this.store.allPiPeriods().map((pi) => ({
      value: pi.id,
      label: `${pi.code} (${formatPiMonthRange(pi.startDate, pi.endDate)})`,
    })),
  ]);

  protected readonly countryOptions = computed((): FilterOption[] => [
    { value: '', label: 'All' },
    ...(this.store.bonusCountryOptions() ?? []),
  ]);

  protected readonly bonusViewModes = BONUS_VIEW_MODES;

  protected readonly emptyFilterMessageSuffix = computed(() =>
    this.canFilterByPi() ? 'a PI' : 'a Bonus Period',
  );

  protected readonly activeBonusDetail = computed((): BonusExpenditureDetail => {
    const mode = this.store.bonusViewMode();
    if (mode === 'bonus-fte') return this.store.bonusFteDetail();
    if (mode === 'max-amount') return this.store.bonusMaxAmountDetail();
    return this.store.bonusExpenditureDetail();
  });

  protected readonly bonusValueFormatter = computed((): ((v: number) => string) => {
    const mode = this.store.bonusViewMode();
    if (mode === 'bonus-fte') return (v) => v.toFixed(1);
    if (mode === 'max-amount') return (v) => v.toLocaleString();
    return (v) => String(Math.round(v));
  });

  protected readonly activeBonusTableDetail = computed((): GroupedDynamicDetail => {
    const detail = this.activeBonusDetail();
    return {
      monthHeaders: detail.monthHeaders,
      grandTotalCounts: detail.grandTotalCounts,
      grandTotalPiTotal: detail.grandTotalPiTotal,
      groups: detail.groups.map((g) => ({
        category: g.category,
        label: g.categoryLabel,
        subtotalCounts: g.subtotalCounts,
        subtotalPiTotal: g.subtotalPiTotal,
        rows: g.rows.map((r) => ({
          id: r.id,
          badgeLabel: SENIORITY_BADGE_CONFIG[r.level].label,
          badgeClasses: `${BASE_BADGE_CLASSES} ${SENIORITY_BADGE_CONFIG[r.level].classes}`,
          counts: r.counts,
          piTotal: r.piTotal,
        })),
      })),
    };
  });

  protected readonly bonusCountryLabel = computed((): string => {
    const country = this.store.selectedBonusCountry();
    if (!country) return 'All Countries';
    return country.charAt(0).toUpperCase() + country.slice(1).toLowerCase();
  });

  protected readonly bonusTableTitle = computed((): string => {
    const mode = this.store.bonusViewMode();
    const country = this.bonusCountryLabel();
    if (mode === 'bonus-fte') return `Bonus FTE by Position. ${country}`;
    if (mode === 'max-amount') return `Max Bonus Amount by Position. ${country}`;
    return `Headcount by Position. ${country}`;
  });
}
