import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { UserService } from '@core/services/user/user.service';
import { ADMIN_AND_DELIVERY_COACH, hasRole } from '@helpers/permissions';
import { HasRoleDirective } from '@core/directives/has-role.directive';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { DatePickerComponent } from '@shared/ui-kit/date-picker/date-picker.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TableColumn, TableRowAction, TableStatusConfig } from '@core/types/table.types';
import { PAGE_SIZE } from '@helpers/pagination.utils';
import type { Pi } from '@core/types/pi.types';
import { PiStore } from '@store/pi.store';
import { PI_STATUS_LABELS, STATUS_OPTIONS } from '@core/data/pi.data';
import { formatStartDate } from '@helpers/date.utils';
import { predictPiCode } from '@helpers/pi.utils';

type NullableDate = Date | null;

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
    ConfirmDeleteModalComponent,
    HasRoleDirective,
    SpinnerComponent,
  ],
  providers: [PiStore],
  templateUrl: './pi-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:click)': 'onDocumentClick($event)' },
})
export class PiListComponent {
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);
  protected readonly store = inject(PiStore);
  protected readonly statusOptions = STATUS_OPTIONS;
  protected readonly pageSize = PAGE_SIZE;
  protected readonly startDate = signal<NullableDate>(null);
  protected readonly endDate = signal<NullableDate>(null);
  protected readonly selectedFramework = signal('');
  protected readonly adminAndDc = ADMIN_AND_DELIVERY_COACH;

  private readonly canManagePi = computed(() =>
    hasRole(this.userService.role(), ADMIN_AND_DELIVERY_COACH),
  );

  protected readonly dateError = computed<string | null>(() => {
    const start = this.startDate();
    const end = this.endDate();
    if (!start || !end) return null;
    if (start.getTime() === end.getTime()) return 'Start date and end date cannot be the same.';
    if (start > end) return 'Start date must be before the end date.';
    return null;
  });

  protected readonly frameworkError = computed<string | null>(() => {
    if (!this.startDate() || !this.endDate() || this.dateError()) return null;
    if (!this.selectedFramework()) return 'Please select a scoring framework.';
    return null;
  });

  protected readonly codeError = computed<string | null>(() => {
    const start = this.startDate();
    if (!start || this.dateError()) return null;
    const predictedCode = predictPiCode(start, this.store.piPeriods());
    const alreadyExists = this.store.piPeriods().some((pi) => pi.code === predictedCode);
    return alreadyExists ? `PI period with code '${predictedCode}' already exists` : null;
  });

  protected readonly periodError = computed<string | null>(
    () => this.dateError() ?? this.codeError(),
  );

  protected readonly isCreatePiValid = computed(
    () =>
      !!this.startDate() &&
      !!this.endDate() &&
      !!this.selectedFramework() &&
      !this.periodError() &&
      !this.frameworkError(),
  );

  protected readonly columns: readonly TableColumn<Pi>[] = [
    { header: 'Name', cell: (pi) => pi.code },
    { header: 'Start Date', cell: (pi) => formatStartDate(pi.startDate) },
    { header: 'End Date', cell: (pi) => (pi.endDate ? formatStartDate(pi.endDate) : '—') },
  ];

  protected readonly rowActions = computed((): readonly TableRowAction<Pi>[] => [
    {
      label: 'View',
      handler: (pi) => void this.router.navigate(['/pi', pi.id]),
    },
    {
      label: 'Activate',
      handler: (pi) => void this.store.activate(pi),
      show: (pi) => pi.status === 'UPCOMING' && this.canManagePi(),
    },
    {
      label: 'Deactivate',
      handler: (pi) => void this.store.deactivate(pi),
      show: (pi) => pi.status === 'ONGOING' && this.canManagePi(),
    },
    {
      label: 'Finalize',
      handler: (pi) => void this.store.finalize(pi),
      show: (pi) => pi.status === 'COMPUTING' && this.canManagePi(),
    },
    {
      label: 'Delete',
      handler: (pi) => this.store.openDeleteConfirm(pi),
      show: (pi) => pi.status === 'UPCOMING' && this.canManagePi(),
    },
  ]);

  protected readonly statusConfig: TableStatusConfig<Pi> = {
    value: (pi) => PI_STATUS_LABELS[pi.status] ?? pi.status,
    activeValue: 'Ongoing',
    activeClasses: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
    inactiveClasses: 'bg-brandGray-50 border-brandGray-100 text-brandGray-800',
    classesMap: {
      Ongoing: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
      Upcoming: 'bg-brandWarning-50 border-brandWarning-100 text-brandWarning-800',
      Computing: 'bg-lightBlue-50 border-lightBlue-100 text-lightBlue-800',
      Completed: 'bg-brandDarkBlue-50 border-brandDarkBlue-100 text-brandDarkBlue-800',
    },
  };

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

  protected onStartDateChange(date: NullableDate): void {
    this.startDate.set(date);
  }

  protected onEndDateChange(date: NullableDate): void {
    this.endDate.set(date);
  }
}
