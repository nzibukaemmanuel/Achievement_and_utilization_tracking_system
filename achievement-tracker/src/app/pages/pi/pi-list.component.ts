import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { ButtonComponent } from '@shared/components/button/button.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { DropdownFilterComponent } from '@shared/components/dropdown-filter/dropdown-filter.component';
import { TableComponent } from '@shared/components/table/table.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import { DatePickerComponent } from '@shared/components/date-picker/date-picker.component';
import { IconComponent } from '@shared/components/icon/icon.component';
import { TableColumn, TableRowAction, TableStatusConfig } from '@shared/types/table.types';
import { FilterOption } from '@shared/types/filter-option';
import { PAGE_SIZE } from '@shared/utils/pagination.utils';
import type { Pi } from '@core/types/pi.types';
import { PiStore } from '@store/pi.store';

const PI_STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Active',
  UPCOMING: 'Upcoming',
  COMPLETED: 'Completed',
  FINALIZED: 'Finalized',
};

const STATUS_OPTIONS: FilterOption[] = [
  { value: '', label: 'All' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'UPCOMING', label: 'Upcoming' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'FINALIZED', label: 'Finalized' },
];

const formatStartDate = (iso: string): string => {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

@Component({
  selector: 'auts-pi-list',
  imports: [
    ButtonComponent,
    EmptyStateComponent,
    SearchBarComponent,
    DropdownFilterComponent,
    TableComponent,
    PaginationComponent,
    AddModalComponent,
    DatePickerComponent,
    IconComponent,
  ],
  providers: [PiStore],
  templateUrl: './pi-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiListComponent {
  private readonly router = inject(Router);
  protected readonly store = inject(PiStore);
  protected readonly statusOptions = STATUS_OPTIONS;
  protected readonly pageSize = PAGE_SIZE;
  protected readonly startDate = signal<Date | null>(null);
  protected readonly endDate = signal<Date | null>(null);
  protected readonly selectedFramework = signal('');

  protected readonly isCreatePiValid = computed(
    () => !!this.startDate() && !!this.endDate() && !!this.selectedFramework(),
  );

  protected readonly columns: readonly TableColumn<Pi>[] = [
    { header: 'Name', cell: (pi) => pi.code },
    { header: 'Start Date', cell: (pi) => formatStartDate(pi.startDate) },
  ];

  protected readonly rowActions: readonly TableRowAction<Pi>[] = [
    {
      label: 'View',
      handler: (pi) => void this.router.navigate(['/pi', pi.id]),
    },
    {
      label: 'Activate',
      handler: (pi) => void this.store.activate(pi),
      show: (pi) => pi.status === 'UPCOMING',
    },
    {
      label: 'Deactivate',
      handler: (pi) => void this.store.deactivate(pi),
      show: (pi) => pi.status === 'ACTIVE',
    },
    { label: 'Delete', handler: (pi) => void this.store.deletePi(pi) },
  ];

  protected readonly statusConfig: TableStatusConfig<Pi> = {
    value: (pi) => PI_STATUS_LABELS[pi.status] ?? pi.status,
    activeValue: 'Active',
    activeClasses: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
    inactiveClasses: 'bg-brandGray-50 border-brandGray-100 text-brandGray-800',
  };

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown]')) {
      this.store.closeMenu();
    }
  }

  protected onCreatePiConfirmed(): void {
    void this.store.createPi({
      startDate: this.startDate(),
      endDate: this.endDate(),
      scoringFrameworkId: this.selectedFramework(),
    });
    this.startDate.set(null);
    this.endDate.set(null);
    this.selectedFramework.set('');
  }

  protected onStartDateChange(date: Date | null): void {
    this.startDate.set(date);
  }

  protected onEndDateChange(date: Date | null): void {
    this.endDate.set(date);
  }
}
