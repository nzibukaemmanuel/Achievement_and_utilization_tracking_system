import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { CardComponent } from '@shared/ui-kit/card/card.component';
import { DashboardStore } from '@store/dashboard.store';
import type { BonusViewMode } from '@core/types/store.types';
import type { BonusExpenditureDetail } from '@core/types/dashboard.types';
import type { GroupedDynamicDetail } from '@core/types/table.types';
import type { FilterOption } from '@core/types/filter-option.types';
import {
  SENIORITY_BADGE_CONFIG,
  formatPiMonthRange,
  BASE_BADGE_CLASSES,
} from '@core/data/dashboard.data';
import type { IconName } from '@shared/ui-kit/icon/icon.component';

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

  constructor() {
    const saved = localStorage.getItem('dashboard_bonus_pi');
    if (saved) this.store.setBonusPiPeriod(saved);

    effect(() => localStorage.setItem('dashboard_bonus_pi', this.store.selectedBonusPiPeriod()));

    effect(() => {
      const periods = this.store.allPiPeriods();
      if (periods.length) {
        const activeCode = this.store.justEndedPiCode();
        const active =
          (activeCode ? periods.find((p) => p.code === activeCode) : null) ?? periods[0];
        if (active && !this.store.selectedBonusPiPeriod()) this.store.setBonusPiPeriod(active.id);
      }
    });

    effect(() => {
      const piPeriodId = this.store.selectedBonusPiPeriod();
      const country = this.store.selectedBonusCountry();
      if (piPeriodId) this.store.loadBonusExpenditure(piPeriodId, country || null);
    });
  }

  protected readonly piPeriodOptions = computed((): FilterOption[] => [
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

  protected readonly bonusViewModes: readonly {
    label: string;
    value: BonusViewMode;
    icon: IconName;
  }[] = [
    { label: 'Headcount', value: 'headcount', icon: 'users' },
    { label: 'Bonus FTE', value: 'bonus-fte', icon: 'bar-chart-3' },
    { label: 'Max Amount', value: 'max-amount', icon: 'chart-no-axes-column-increasing' },
  ];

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
