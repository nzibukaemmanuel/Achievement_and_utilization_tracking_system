import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DropdownFilterComponent } from '@shared/components/dropdown-filter/dropdown-filter.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import type { FilterOption } from '@shared/types/filter-option';

@Component({
  selector: 'auts-projects-toolbar',
  imports: [SearchBarComponent, DropdownFilterComponent],
  templateUrl: './projects-toolbar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsToolbarComponent {
  public readonly projectSearchQuery = input('');
  public readonly typeFilterOptions = input.required<FilterOption[]>();
  public readonly selectedTypeFilter = input('');
  public readonly lastSyncedDate = input('');

  public readonly projectSearchChange = output<string>();
  public readonly typeFilterChange = output<string>();
}
