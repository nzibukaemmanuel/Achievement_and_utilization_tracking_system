import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DropdownFilterComponent } from '@shared/components/dropdown-filter/dropdown-filter.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import type { FilterOption } from '@shared/types/filter-option';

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
  public readonly lastSyncedDate = input('');

  public readonly searchChange = output<string>();
  public readonly positionFilterChange = output<string>();
}
