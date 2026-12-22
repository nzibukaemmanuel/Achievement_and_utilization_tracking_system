import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { toInitials } from '@helpers/string.utils';
import { formatDateShort } from '@helpers/date.utils';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import type { BonusDetailRow } from '@shared/components/add-modal/add-modal.component';
import { BonusScoresStore } from '@store/bonus-scores.store';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import type { BonusScoresExportFormat, EarnedBonusItem } from '@core/types/bonus-scores.types';
import { BONUS_SCORES_EXPORT_FORMATS } from '@core/data/bonus-scores-export.data';
import {
  buildBonusDetailRows,
  buildBonusScoresColumns,
  SENIORITY_LABELS,
} from '@core/data/bonus-calculator.data';
import type { BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb.component';

@Component({
  selector: 'auts-bonus-scores-page',
  host: { '(document:click)': 'closeExportMenu($event)' },
  imports: [
    ButtonComponent,
    SearchBarComponent,
    DropdownFilterComponent,
    EmptyStateComponent,
    SpinnerComponent,
    BreadcrumbComponent,
    TableComponent,
    PaginationComponent,
    IconComponent,
    AddModalComponent,
  ],
  providers: [BonusScoresStore],
  templateUrl: './bonus-scores-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusScoresPageComponent implements OnInit {
  protected readonly store = inject(BonusScoresStore);
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _bonusPeriodService = inject(BonusPeriodService);

  protected readonly toInitials = toInitials;

  protected readonly exportFormats = BONUS_SCORES_EXPORT_FORMATS;
  protected readonly exportMenuOpen = signal(false);

  protected readonly breadcrumbs = signal<BreadcrumbItem[]>([
    { label: 'Monthly Scores', routerLink: '/bonus-calculator/finance' },
    { label: 'Bonus Scores' },
  ]);

  private readonly _nameCellTpl =
    viewChild.required<TemplateRef<{ $implicit: EarnedBonusItem }>>('nameCellTpl');
  private readonly _chevronCellTpl =
    viewChild.required<TemplateRef<{ $implicit: EarnedBonusItem }>>('chevronCellTpl');

  protected readonly columns = computed(() =>
    buildBonusScoresColumns(
      this._nameCellTpl(),
      this._chevronCellTpl(),
      this.store.projectMap(),
      this.store.seniorityMap(),
    ),
  );

  protected readonly bonusSeniorityLabel = computed(() => {
    const emp = this.store.selectedEmployee();
    if (!emp) return '';
    return SENIORITY_LABELS[emp.seniorityLevel] ?? emp.seniorityLevel;
  });

  protected readonly bonusTotalScore = computed(() => {
    const emp = this.store.selectedEmployee();
    if (!emp) return '';
    return `${emp.score.toFixed(2)}%`;
  });

  protected readonly bonusRows = computed<BonusDetailRow[]>(() =>
    buildBonusDetailRows(this.store.monthlyEarnedBonuses()),
  );

  public ngOnInit() {
    const bonusPeriodId: string | null = this._route.snapshot.queryParams['bonusPeriodId'] ?? null;

    if (bonusPeriodId) {
      this.breadcrumbs.set([
        {
          label: 'Monthly Scores',
          routerLink: '/bonus-calculator/finance',
          queryParams: { bonusPeriodId },
        },
        { label: 'Bonus Scores' },
      ]);
      void this.store.initialize(bonusPeriodId);
      return;
    }
    this._bonusPeriodService.load().then(async () => {
      const latest = this._bonusPeriodService.bonusPeriods()[0] ?? null;
      await this.store.initialize(latest?.id ?? null);
      if (latest && this.store.totalElements() === 0) {
        void this.store.selectBonusPeriod('');
      }
    });
  }

  protected onBonusPeriodSelect(id: string): void {
    void this.store.selectBonusPeriod(id);
    void this._router.navigate([], {
      queryParams: id ? { bonusPeriodId: id } : {},
      queryParamsHandling: 'merge',
    });
    const backParams: Record<string, string> = {};
    if (id) backParams['bonusPeriodId'] = id;
    this.breadcrumbs.set([
      {
        label: 'Monthly Scores',
        routerLink: '/bonus-calculator/finance',
        queryParams: Object.keys(backParams).length ? backParams : undefined,
      },
      { label: 'Bonus Scores' },
    ]);
  }

  protected readonly lastCalculatedLabel = computed(() => {
    const iso = this.store.lastComputedAt();
    return iso ? formatDateShort(iso) : '';
  });

  protected readonly tableTitle = computed(() => {
    const label = this.store.bonusPeriodLabel();
    return label ? `${label} Bonus Scores` : '';
  });

  /** Nothing to export while the list loads, while an export runs, or when the filters leave no rows. */
  protected readonly canExport = computed(
    () =>
      !this.store.loading() && !this.store.exporting() && this.store.filteredBonuses().length > 0,
  );

  protected toggleExportMenu(): void {
    this.exportMenuOpen.update((open) => !open);
  }

  protected closeExportMenu(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest?.('[data-export-dropdown]')) return;
    this.exportMenuOpen.set(false);
  }

  protected async onExportClicked(format: BonusScoresExportFormat): Promise<void> {
    this.exportMenuOpen.set(false);
    await this.store.exportScores(format);
  }

  protected openModal(bonus: EarnedBonusItem): void {
    void this.store.selectEmployee(bonus);
  }
}
