import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { BonusScoresStore } from '@store/bonus-scores.store';
import { BonusScoresTableComponent } from '../components/bonus-scores-table/bonus-scores-table.component';
import { BonusDetailModalComponent } from '../components/bonus-detail-modal/bonus-detail-modal.component';
import type { EmployeeScoreGroup } from '@core/types/bonus-calculator.types';

@Component({
  selector: 'auts-bonus-scores-page',
  imports: [
    ButtonComponent,
    SearchBarComponent,
    DropdownFilterComponent,
    EmptyStateComponent,
    SpinnerComponent,
    BreadcrumbComponent,
    BonusScoresTableComponent,
    BonusDetailModalComponent,
  ],
  providers: [BonusScoresStore],
  templateUrl: './bonus-scores-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusScoresPageComponent implements OnInit {
  protected readonly store = inject(BonusScoresStore);
  private readonly route = inject(ActivatedRoute);

  protected readonly breadcrumbs = [
    { label: 'Monthly Scores', routerLink: '/bonus-calculator' },
    { label: 'Bonus Scores' },
  ];

  ngOnInit(): void {
    const piPeriodId: string | null = this.route.snapshot.queryParams['piPeriodId'] ?? null;
    void this.store.initialize(piPeriodId);
  }

  protected openModal(group: EmployeeScoreGroup): void {
    this.store.selectGroup(group);
  }
}
