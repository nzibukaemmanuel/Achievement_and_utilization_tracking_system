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
import { TabNavComponent } from '@shared/ui-kit/tab-nav/tab-nav.component';
import { BonusScoresStore } from '@store/bonus-scores.store';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import type { EarnedBonusItem } from '@core/types/bonus-scores.types';
import type { IndividualMonthlyScoreItem, ViewMode } from '@core/types/bonus-calculator.types';
import {
  BONUS_SCORES_TABS,
  buildBonusScoresColumns,
  SENIORITY_LABELS,
} from '@core/data/bonus-calculator.data';
import { MONTH_NAMES } from '@core/data/date.data';
import type { BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb.component';
import { ADMIN_ONLY, hasRole } from '@helpers/permissions';
import { UserService } from '@core/services/user/user.service';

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
    TabNavComponent,
  ],
  providers: [BonusScoresStore],
  templateUrl: './bonus-scores-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusScoresPageComponent implements OnInit {
  protected readonly store = inject(BonusScoresStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly bonusPeriodService = inject(BonusPeriodService);
  private readonly userService = inject(UserService);

  protected readonly toInitials = toInitials;
  protected readonly isAdmin = computed(() => hasRole(this.userService.role(), ADMIN_ONLY));
  private viewSegment: ViewMode = 'staffing';

  protected readonly tabs = BONUS_SCORES_TABS;

  protected readonly breadcrumbs = signal<BreadcrumbItem[]>([
    { label: 'Monthly Scores', routerLink: '/bonus-calculator/staffing' },
    { label: 'Bonus Scores' },
  ]);

  private readonly nameCellTpl =
    viewChild.required<TemplateRef<{ $implicit: EarnedBonusItem }>>('nameCellTpl');
  private readonly chevronCellTpl =
    viewChild.required<TemplateRef<{ $implicit: EarnedBonusItem }>>('chevronCellTpl');

  protected readonly columns = computed(() =>
    buildBonusScoresColumns(
      this.nameCellTpl(),
      this.chevronCellTpl(),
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

  protected readonly bonusRows = computed<BonusDetailRow[]>(() => {
    const allItems = this.store.monthlyGroups().flatMap((g) => [g.primary, ...g.extras]);

    const byProject = new Map<string, IndividualMonthlyScoreItem[]>();
    for (const item of allItems) {
      const group = byProject.get(item.project.id) ?? [];
      byProject.set(item.project.id, [...group, item]);
    }

    return [...byProject.values()]
      .flatMap((items) =>
        [...items].sort((a, b) => a.periodYear - b.periodYear || a.periodMonth - b.periodMonth),
      )
      .map((item) => ({
        month: MONTH_NAMES[item.periodMonth - 1] ?? '',
        maxBonus: item.maxBonus != null ? String(item.maxBonus) : '—',
        bonus: `${item.score.toFixed(2)}%`,
      }));
  });

  public ngOnInit() {
    this.route.params.subscribe((routeParams) => {
      this.viewSegment = routeParams['view'] === 'finance' ? 'finance' : 'staffing';

      const bonusPeriodId: string | null = this.route.snapshot.queryParams['bonusPeriodId'] ?? null;

      if (bonusPeriodId) {
        this.breadcrumbs.set([
          {
            label: 'Monthly Scores',
            routerLink: `/bonus-calculator/${this.viewSegment}`,
            queryParams: { bonusPeriodId },
          },
          { label: 'Bonus Scores' },
        ]);
        void this.store.initialize(bonusPeriodId);
        return;
      }
      this.bonusPeriodService.load().then(() => {
        const latest = this.bonusPeriodService.bonusPeriods()[0] ?? null;
        void this.store.initialize(latest?.id ?? null);
      });
    });
  }

  protected onBonusPeriodSelect(id: string): void {
    void this.store.selectBonusPeriod(id);
    void this.router.navigate([], {
      queryParams: id ? { bonusPeriodId: id } : {},
      queryParamsHandling: 'merge',
    });
    const backParams: Record<string, string> = {};
    if (id) backParams['bonusPeriodId'] = id;
    this.breadcrumbs.set([
      {
        label: 'Monthly Scores',
        routerLink: `/bonus-calculator/${this.viewSegment}`,
        queryParams: Object.keys(backParams).length ? backParams : undefined,
      },
      { label: 'Bonus Scores' },
    ]);
  }

  protected readonly lastCalculatedLabel = computed(() => {
    const iso = this.store.lastComputedAt();
    return iso ? formatDateShort(iso) : '';
  });

  protected openModal(bonus: EarnedBonusItem): void {
    void this.store.selectEmployee(bonus);
  }
}
