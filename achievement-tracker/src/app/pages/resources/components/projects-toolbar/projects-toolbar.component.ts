import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { DatePickerComponent } from '@shared/ui-kit/date-picker/date-picker.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import type { FilterOption } from '@core/types/filter-option.types';

@Component({
  selector: 'auts-projects-toolbar',
  imports: [SearchBarComponent, DropdownFilterComponent, DatePickerComponent, IconComponent],
  templateUrl: './projects-toolbar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsToolbarComponent {
  public readonly projectSearchQuery = input('');
  public readonly typeFilterOptions = input.required<FilterOption[]>();
  public readonly selectedTypeFilter = input('');
  public readonly dateFrom = input<Date | null>(null);
  public readonly dateTo = input<Date | null>(null);
  public readonly lastSyncedDate = input('');

  public readonly projectSearchChange = output<string>();
  public readonly typeFilterChange = output<string>();
  public readonly dateFromChange = output<Date | null>();
  public readonly dateToChange = output<Date | null>();
}
