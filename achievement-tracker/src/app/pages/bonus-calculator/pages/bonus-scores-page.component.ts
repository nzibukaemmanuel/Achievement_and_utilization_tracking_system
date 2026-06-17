import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
  TemplateRef,
  ViewChild,
} from '@angular/core';
import { formatDate } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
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
import type { PiEarnedBonusItem } from '@core/types/bonus-scores.types';
import type { IndividualMonthlyScoreItem } from '@core/types/bonus-calculator.types';
import type { TableColumn } from '@core/types/table.types';
import { SENIORITY_LABELS } from '@core/data/bonus-calculator.data';
import { MONTH_NAMES } from '@core/data/date.data';
import type { BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb.component';

@Component({
  selector: 'auts-bonus-scores-page',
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
export class BonusScoresPageComponent implements OnInit, AfterViewInit {
  protected readonly store = inject(BonusScoresStore);
  private readonly route = inject(ActivatedRoute);

  protected readonly breadcrumbs = signal<BreadcrumbItem[]>([
    { label: 'Monthly Scores', routerLink: '/bonus-calculator' },
    { label: 'Bonus Scores' },
  ]);

  @ViewChild('nameCellTpl') private nameCellTpl!: TemplateRef<{ $implicit: PiEarnedBonusItem }>;
  @ViewChild('chevronCellTpl') private chevronCellTpl!: TemplateRef<{
    $implicit: PiEarnedBonusItem;
  }>;

  protected readonly columns = signal<TableColumn<PiEarnedBonusItem>[]>([]);

  protected readonly bonusInitials = computed(() => {
    const emp = this.store.selectedEmployee();
    if (!emp) return '';
    return emp.fullName
      .split(' ')
      .map((n) => n[0] ?? '')
      .slice(0, 2)
      .join('')
      .toUpperCase();
  });

  protected readonly bonusSeniorityLabel = computed(() => {
    const emp = this.store.selectedEmployee();
    if (!emp) return '';
    return SENIORITY_LABELS[emp.seniorityLevel] ?? emp.seniorityLevel;
  });

  protected readonly bonusRows = computed<BonusDetailRow[]>(() => {
    const allItems: IndividualMonthlyScoreItem[] = [];
    this.store.monthlyGroups().forEach((g) => {
      allItems.push(g.primary);
      allItems.push(...g.extras);
    });

    // Group by project, sort each project's months chronologically, then flatten
    const byProject = new Map<string, IndividualMonthlyScoreItem[]>();
    allItems.forEach((item) => {
      const group = byProject.get(item.project.id) ?? [];
      group.push(item);
      byProject.set(item.project.id, group);
    });

    const result: IndividualMonthlyScoreItem[] = [];
    byProject.forEach((items) => {
      items.sort((a, b) =>
        a.periodYear !== b.periodYear ? a.periodYear - b.periodYear : a.periodMonth - b.periodMonth,
      );
      result.push(...items);
    });

    return result.map((item) => ({
      month: MONTH_NAMES[item.periodMonth - 1] ?? '',
      project: item.project.name,
      bonus: `${item.score.toFixed(2)}%`,
    }));
  });

  public ngOnInit(): void {
    const piPeriodId: string | null = this.route.snapshot.queryParams['piPeriodId'] ?? null;
    void this.store.initialize(piPeriodId);
    if (piPeriodId) {
      this.breadcrumbs.set([
        {
          label: 'Monthly Scores',
          routerLink: '/bonus-calculator',
          queryParams: { piPeriodId },
        },
        { label: 'Bonus Scores' },
      ]);
    }
  }

  public ngAfterViewInit(): void {
    this.columns.set([
      {
        kind: 'template',
        header: 'Employee Name',
        templateRef: this.nameCellTpl,
        colWidth: 'w-64',
      },
      {
        header: 'Project',
        cell: (b) => this.store.projectMap().get(b.employee.id) ?? '—',
        colWidth: 'w-44',
      },
      {
        header: 'Position',
        cell: (b) => {
          const raw = this.store.seniorityMap().get(b.employee.id) ?? '';
          return (SENIORITY_LABELS[raw] ?? raw) || '—';
        },
        colWidth: 'w-44',
      },
      {
        header: 'Bonus Scores',
        cell: (b) => `${b.score.toFixed(2)}%`,
        colWidth: 'w-40',
      },
      {
        kind: 'template',
        header: '',
        templateRef: this.chevronCellTpl,
        colWidth: 'w-12',
      },
    ]);
  }

  protected getInitials(fullName: string): string {
    return fullName
      .split(' ')
      .map((n) => n[0] ?? '')
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }

  protected openModal(bonus: PiEarnedBonusItem): void {
    void this.store.selectEmployee(bonus);
  }

  protected formatLastCalculated(isoString: string): string {
    return formatDate(isoString, 'd MMM y', 'en-GB');
  }
}
