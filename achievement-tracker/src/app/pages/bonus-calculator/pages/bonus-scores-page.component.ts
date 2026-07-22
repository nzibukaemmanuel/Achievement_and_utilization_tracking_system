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
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import type { BonusDetailRow } from '@shared/components/add-modal/add-modal.component';
import { BonusScoresStore } from '@store/bonus-scores.store';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import type { EarnedBonusItem } from '@core/types/bonus-scores.types';
import type { ViewMode } from '@core/types/bonus-calculator.types';
import {
  buildBonusDetailRows,
  buildBonusScoresColumns,
  SENIORITY_LABELS,
} from '@core/data/bonus-calculator.data';
import type { BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb.component';

@Component({
  selector: 'auts-bonus-scores-page',
  imports: [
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
  private _viewSegment: ViewMode = 'staffing';

  protected readonly breadcrumbs = signal<BreadcrumbItem[]>([
    { label: 'Monthly Scores', routerLink: '/bonus-calculator/staffing' },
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
    this._route.params.subscribe((routeParams) => {
      this._viewSegment = routeParams['view'] === 'finance' ? 'finance' : 'staffing';

      const bonusPeriodId: string | null =
        this._route.snapshot.queryParams['bonusPeriodId'] ?? null;

      if (bonusPeriodId) {
        this.breadcrumbs.set([
          {
            label: 'Monthly Scores',
            routerLink: `/bonus-calculator/${this._viewSegment}`,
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
        routerLink: `/bonus-calculator/${this._viewSegment}`,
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

  protected openModal(bonus: EarnedBonusItem): void {
    void this.store.selectEmployee(bonus);
  }
}
