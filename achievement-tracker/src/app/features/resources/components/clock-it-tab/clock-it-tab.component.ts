import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ClockItToolbarComponent } from '@resources/components/clock-it-toolbar/clock-it-toolbar.component';
import { CLOCK_IT_LAST_SYNCED_DATE } from '@resources/data/clock-it.data';
import type { ClockItEntry } from '@resources/types/clock-it.types';
import type { FilterOption } from '@shared/types/filter-option';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { TableComponent } from '@shared/components/table/table.component';
import { TableColumn } from '@shared/types/table.types';
import { getPageButtonClasses, usePagination } from '@shared/utils/pagination.utils';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

@Component({
  selector: 'auts-clock-it-tab',
  imports: [ClockItToolbarComponent, EmptyStateComponent, TableComponent],
  templateUrl: './clock-it-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClockItTabComponent {
  // Public inputs
  public readonly allEntries = input.required<readonly ClockItEntry[]>();
  public readonly projectOptions = input<FilterOption[]>([{ value: '', label: 'All projects' }]);

  // Public outputs
  public readonly clockItProjectFilterChange = output<string>();
  public readonly clockItPeriodFilterChange = output<{ month: number; year: number } | null>();

  // Protected fields
  protected readonly lastSyncedDate = CLOCK_IT_LAST_SYNCED_DATE;

  protected readonly searchQuery = signal('');
  protected readonly projectFilter = signal('');
  protected readonly periodFilter = signal('');

  // Backend handles project and period filtering; only search is done client-side
  protected readonly filteredEntries = computed(() => {
    const searchQuery = this.searchQuery().toLowerCase();
    return this.allEntries().filter(
      (entry) => !searchQuery || entry.employeeName.toLowerCase().includes(searchQuery),
    );
  });

  protected readonly pagination = usePagination(this.filteredEntries);

  protected readonly columns = computed((): TableColumn<ClockItEntry>[] => [
    { kind: 'template', header: 'Employee Name', templateRef: this.nameCell() },
    { kind: 'text', header: 'Project', cell: (e) => e.projectName },
    { kind: 'text', header: 'Clock Date', cell: (e) => e.period },
  ]);

  // Private fields
  private readonly nameCell =
    viewChild.required<TemplateRef<{ $implicit: ClockItEntry }>>('nameCell');

  protected onSearch(searchValue: string): void {
    this.searchQuery.set(searchValue);
    this.pagination.reset();
  }

  protected onProjectFilter(projectId: string): void {
    this.projectFilter.set(projectId);
    this.pagination.reset();
    this.clockItProjectFilterChange.emit(projectId);
  }

  protected onPeriodFilter(period: string): void {
    this.periodFilter.set(period);
    this.pagination.reset();
    if (!period) {
      this.clockItPeriodFilterChange.emit(null);
    } else {
      const [monthName, yearStr] = period.split('-');
      const month = MONTH_NAMES.indexOf(monthName) + 1;
      this.clockItPeriodFilterChange.emit({ month, year: Number(yearStr) });
    }
  }

  protected navigateToPage(pageNumber: number | '...'): void {
    if (typeof pageNumber === 'number') {
      this.pagination.goTo(pageNumber);
    }
  }

  protected getPageButtonClasses(pageNumber: number): string {
    return getPageButtonClasses(this.pagination.currentPage(), pageNumber);
  }
}
