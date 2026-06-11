import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { BonusCalculatorStore } from '@store/bonus-calculator.store';
import { GroupedScoresTableComponent } from '../components/grouped-scores-table/grouped-scores-table.component';

@Component( {
  selector: 'auts-bonus-calculator-page',
  imports: [
    ButtonComponent,
    SearchBarComponent,
    DropdownFilterComponent,
    EmptyStateComponent,
    SpinnerComponent,
    GroupedScoresTableComponent,
  ],
  providers: [BonusCalculatorStore],
  templateUrl: './individual-monthly-score-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
} )
export class BonusCalculatorPageComponent {
  protected readonly store = inject( BonusCalculatorStore );
}
