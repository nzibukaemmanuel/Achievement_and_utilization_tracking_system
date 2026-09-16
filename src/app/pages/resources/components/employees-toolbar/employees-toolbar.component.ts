import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import type { FilterOption } from '@core/types/filter-option.types';

@Component({
  selector: 'auts-employees-toolbar',
  imports: [SearchBarComponent, DropdownFilterComponent],
  templateUrl: './employees-toolbar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeesToolbarComponent {
  public readonly searchQuery = input('');
  public readonly positionFilterOptions = input.required<FilterOption[]>();
  public readonly selectedPositionFilter = input('');
  public readonly countryFilterOptions = input.required<FilterOption[]>();
  public readonly selectedCountryFilter = input('');
  public readonly lastSyncedDate = input('');

  public readonly searchChange = output<string>();
  public readonly positionFilterChange = output<string>();
  public readonly countryFilterChange = output<string>();
}
