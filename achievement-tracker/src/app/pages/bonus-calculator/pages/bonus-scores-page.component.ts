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
import { PiService } from '@core/services/pi/pi.service';
import type { PiEarnedBonusItem } from '@core/types/bonus-scores.types';
import type { IndividualMonthlyScoreItem } from '@core/types/bonus-calculator.types';
import { buildBonusScoresColumns, SENIORITY_LABELS } from '@core/data/bonus-calculator.data';
import { MONTH_NAMES } from '@core/data/date.data';
import type { BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb.component';
import { ADMIN_ONLY, hasRole } from '@helpers/permissions';
import { UserService } from '@core/services/user/user.service';
import { NgClass } from '@angular/common';

type ViewMode = 'staffing' | 'finance';

@Component({
  selector: 'auts-bonus-scores-page',
  imports: [
    NgClass,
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
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly piService = inject(PiService);
  private readonly userService = inject(UserService);

  protected readonly toInitials = toInitials;
  protected readonly isAdmin = computed(() => hasRole(this.userService.role(), ADMIN_ONLY));
  protected readonly viewMode = signal<ViewMode>('staffing');

  protected readonly breadcrumbs = signal<BreadcrumbItem[]>([
    { label: 'Monthly Scores', routerLink: '/bonus-calculator' },
    { label: 'Bonus Scores' },
  ]);

  private readonly nameCellTpl =
    viewChild.required<TemplateRef<{ $implicit: PiEarnedBonusItem }>>('nameCellTpl');
  private readonly chevronCellTpl =
    viewChild.required<TemplateRef<{ $implicit: PiEarnedBonusItem }>>('chevronCellTpl');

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
        project: item.project.name,
        bonus: `${item.score.toFixed(2)}%`,
      }));
  });

  public ngOnInit() {
    const params = this.route.snapshot.queryParams;
    const piPeriodId: string | null = params['piPeriodId'] ?? null;
    const view: string | undefined = params['view'];

    if (view === 'finance') this.viewMode.set('finance');

    if (piPeriodId) {
      this.breadcrumbs.set([
        {
          label: 'Monthly Scores',
          routerLink: '/bonus-calculator',
          queryParams: view ? { piPeriodId, view } : { piPeriodId },
        },
        { label: 'Bonus Scores' },
      ]);
      void this.store.initialize(piPeriodId);
      return;
    }
    this.piService.loadJustEndedPi().then((pi) => {
      void this.store.initialize(pi?.id ?? null);
    });
  }

  protected selectViewMode(mode: ViewMode): void {
    this.viewMode.set(mode);
    void this.router.navigate([], {
      queryParams: { view: mode },
      queryParamsHandling: 'merge',
    });
    const piPeriodId = this.store.piPeriodId();
    const backParams: Record<string, string> = { view: mode };
    if (piPeriodId) backParams['piPeriodId'] = piPeriodId;
    this.breadcrumbs.set([
      {
        label: 'Monthly Scores',
        routerLink: '/bonus-calculator',
        queryParams: backParams,
      },
      { label: 'Bonus Scores' },
    ]);
  }

  protected onPiPeriodSelect(id: string): void {
    const view: string | undefined = this.route.snapshot.queryParams['view'];
    void this.store.selectPiPeriod(id);
    void this.router.navigate([], {
      queryParams: id ? { piPeriodId: id } : {},
      queryParamsHandling: 'merge',
    });
    const backParams: Record<string, string> = {};
    if (id) backParams['piPeriodId'] = id;
    if (view) backParams['view'] = view;
    this.breadcrumbs.set([
      {
        label: 'Monthly Scores',
        routerLink: '/bonus-calculator',
        queryParams: Object.keys(backParams).length ? backParams : undefined,
      },
      { label: 'Bonus Scores' },
    ]);
  }

  protected readonly lastCalculatedLabel = computed(() => {
    const iso = this.store.lastComputedAt();
    return iso ? formatDateShort(iso) : '';
  });

  protected openModal(bonus: PiEarnedBonusItem): void {
    void this.store.selectEmployee(bonus);
  }
}
