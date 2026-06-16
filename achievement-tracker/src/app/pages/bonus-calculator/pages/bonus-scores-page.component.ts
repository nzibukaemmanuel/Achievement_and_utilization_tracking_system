import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
  signal,
  TemplateRef,
  ViewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { BonusScoresStore } from '@store/bonus-scores.store';
import { BonusDetailModalComponent } from '../components/bonus-detail-modal/bonus-detail-modal.component';
import type { PiEarnedBonusItem } from '@core/types/bonus-scores.types';
import type { TableColumn } from '@core/types/table.types';

@Component({
  selector: 'auts-bonus-scores-page',
  imports: [
    ButtonComponent,
    DropdownFilterComponent,
    EmptyStateComponent,
    SpinnerComponent,
    BreadcrumbComponent,
    TableComponent,
    PaginationComponent,
    IconComponent,
    BonusDetailModalComponent,
  ],
  providers: [BonusScoresStore],
  templateUrl: './bonus-scores-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusScoresPageComponent implements OnInit, AfterViewInit {
  protected readonly store = inject(BonusScoresStore);
  private readonly route = inject(ActivatedRoute);

  protected readonly breadcrumbs = [
    { label: 'Monthly Scores', routerLink: '/bonus-calculator' },
    { label: 'Bonus Scores' },
  ];

  @ViewChild('nameCellTpl') private nameCellTpl!: TemplateRef<{ $implicit: PiEarnedBonusItem }>;
  @ViewChild('chevronCellTpl') private chevronCellTpl!: TemplateRef<{
    $implicit: PiEarnedBonusItem;
  }>;

  protected readonly columns = signal<TableColumn<PiEarnedBonusItem>[]>([]);

  public ngOnInit(): void {
    const piPeriodId: string | null = this.route.snapshot.queryParams['piPeriodId'] ?? null;
    void this.store.initialize(piPeriodId);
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
        cell: (b) => this.store.seniorityMap().get(b.employee.id) ?? '—',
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
}
