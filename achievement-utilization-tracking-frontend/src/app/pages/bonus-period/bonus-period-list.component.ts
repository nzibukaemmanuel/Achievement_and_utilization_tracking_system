import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { UserService } from '@core/services/user/user.service';
import { ADMIN_AND_FINANCE, ADMIN_AND_STAFFING, hasRole } from '@helpers/permissions';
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
import type { BonusPeriodListItem } from '@core/types/bonus-period.types';
import { BonusPeriodStore } from '@store/bonus-period.store';
import { BONUS_PERIOD_STATUS_LABELS, STATUS_OPTIONS } from '@core/data/bonus-period.data';
import { formatMonthYear } from '@helpers/date.utils';

type NullableDate = Date | null;

@Component({
  selector: 'auts-bonus-period-list',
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
  providers: [BonusPeriodStore],
  templateUrl: './bonus-period-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:click)': 'onDocumentClick($event)' },
})
export class BonusPeriodListComponent {
  private readonly _router = inject(Router);
  private readonly _userService = inject(UserService);
  protected readonly store = inject(BonusPeriodStore);
  protected readonly statusOptions = STATUS_OPTIONS;
  protected readonly pageSize = PAGE_SIZE;
  protected readonly startDate = signal<NullableDate>(null);
  protected readonly endDate = signal<NullableDate>(null);
  protected readonly filterStartDate = signal<NullableDate>(null);
  protected readonly filterEndDate = signal<NullableDate>(null);
  protected readonly editingBonusPeriod = signal<BonusPeriodListItem | null>(null);
  protected readonly linkingBonusPeriod = signal<BonusPeriodListItem | null>(null);
  protected readonly selectedPi = signal('');
  protected readonly hasAssignedPi = signal(false);
  protected readonly piError = signal<string | null>(null);
  protected readonly canManageBonusPeriod = ADMIN_AND_STAFFING;

  private readonly _originalStartDate = signal<NullableDate>(null);
  private readonly _originalEndDate = signal<NullableDate>(null);
  private readonly _originalSelectedPi = signal('');

  protected readonly isLinkPiValid = computed(
    () => !this.piError() && this.selectedPi() !== this._originalSelectedPi(),
  );

  /** Filters are active and periods exist, so an empty list means "nothing matches", not "none yet". */
  protected readonly showNoResults = computed(
    () => this.store.hasActiveFilters() && this.store.bonusPeriods().length > 0,
  );

  protected readonly noResultsDescription = computed(() => {
    const search = this.store.searchQuery().trim();
    return search
      ? `No utilization periods match "${search}". Try a different search or clear your filters.`
      : 'No utilization periods match your search or filters. Try changing or clearing them.';
  });

  protected readonly modalTitle = computed(() =>
    this.editingBonusPeriod() ? 'Edit Utilization Period' : 'Create new Utilization Period',
  );

  protected readonly datesLocked = computed(() => {
    const editing = this.editingBonusPeriod();
    return !!editing && editing.status !== 'UPCOMING';
  });

  private readonly _canFinalizeStaffingCaps = computed(() =>
    hasRole(this._userService.role(), ADMIN_AND_STAFFING),
  );

  private readonly _canManageFinance = computed(() =>
    hasRole(this._userService.role(), ADMIN_AND_FINANCE),
  );

  private static readonly _VALID_QUARTERS: readonly [number, number][] = [
    [11, 1],
    [2, 4],
    [5, 7],
    [8, 10],
  ];

  protected readonly dateError = computed<string | null>(() => {
    const start = this.startDate();
    const end = this.endDate();
    if (!start || !end) return null;
    if (start.getTime() === end.getTime()) return 'Start date and end date cannot be the same.';
    if (start > end) return 'Start date must be before the end date.';
    const startMonth = start.getMonth();
    const endMonth = end.getMonth();
    const isValidQuarter = BonusPeriodListComponent._VALID_QUARTERS.some(
      ([qs, qe]) => startMonth === qs && endMonth === qe,
    );
    if (!isValidQuarter)
      return 'Utilization period dates must align with a fixed quarter: Dec–Feb, Mar–May, Jun–Aug, or Sep–Nov.';
    if (this.overlapsExistingBonusPeriod(start, end))
      return 'Utilization period dates overlap with an existing utilization period.';
    return null;
  });

  private readonly _hasUnsavedChanges = computed(() => {
    if (!this.editingBonusPeriod()) return true;
    return (
      this.startDate()?.getTime() !== this._originalStartDate()?.getTime() ||
      this.endDate()?.getTime() !== this._originalEndDate()?.getTime()
    );
  });

  protected readonly isCreateBonusPeriodValid = computed(
    () => !!this.startDate() && !!this.endDate() && !this.dateError() && this._hasUnsavedChanges(),
  );

  protected readonly columns: readonly TableColumn<BonusPeriodListItem>[] = [
    { header: 'Name', cell: (bp) => bp.code },
    { header: 'Start Date', cell: (bp) => formatMonthYear(bp.startDate) },
    { header: 'End Date', cell: (bp) => (bp.endDate ? formatMonthYear(bp.endDate) : '—') },
  ];

  protected readonly rowActions = computed((): readonly TableRowAction<BonusPeriodListItem>[] => [
    {
      label: 'View',
      handler: (bp) => void this._router.navigate(['/utilization-period', bp.id]),
    },
    {
      label: 'Edit',
      handler: (bp) => this.onEditBonusPeriod(bp),
      show: (bp) =>
        (bp.status === 'UPCOMING' || bp.status === 'ACTIVE') && this._canFinalizeStaffingCaps(),
    },
    {
      label: 'Link to PI',
      handler: (bp) => this.onLinkPi(bp),
      show: (bp) =>
        (bp.status === 'UPCOMING' || bp.status === 'ACTIVE') && this._canFinalizeStaffingCaps(),
    },
    {
      label: 'Activate',
      handler: (bp) => void this.store.activate(bp),
      show: (bp) => bp.status === 'UPCOMING' && this._canFinalizeStaffingCaps(),
    },
    {
      label: 'Close Period',
      handler: (bp) => void this.store.closeBonusPeriod(bp),
      show: (bp) => bp.status === 'FINALIZED' && this._canManageFinance(),
    },
    {
      label: 'Delete',
      handler: (bp) => this.store.openDeleteConfirm(bp),
      show: (bp) => bp.status === 'UPCOMING' && this._canFinalizeStaffingCaps(),
      danger: true,
    },
  ]);

  protected readonly statusConfig: TableStatusConfig<BonusPeriodListItem> = {
    value: (bp) => BONUS_PERIOD_STATUS_LABELS[bp.status] ?? bp.status,
    activeValue: 'Active',
    activeClasses: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
    inactiveClasses: 'bg-brandGray-50 border-brandGray-100 text-brandGray-800',
    classesMap: {
      Active: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
      Upcoming: 'bg-brandOrange-50 border-brandOrange-100 text-brandOrange-800',
      Computing: 'bg-lightBlue-50 border-lightBlue-100 text-lightBlue-800',
      'Finance Review': 'bg-purple-50 border-purple-100 text-purple-800',
      Finalized: 'bg-brandDarkBlue-50 border-brandDarkBlue-100 text-brandDarkBlue-800',
      Closed: 'bg-brandGray-100 border-brandGray-200 text-brandGray-600',
    },
  };

  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown]')) {
      this.store.closeMenu();
    }
  }

  protected async onCreateBonusPeriodConfirmed(): Promise<void> {
    const startDate = this.startDate();
    const endDate = this.endDate();
    if (!startDate || !endDate) return;
    const editing = this.editingBonusPeriod();

    if (editing) {
      if (!this.datesLocked()) {
        await this.store.updateBonusPeriod(editing.id, { startDate, endDate });
      }
    } else {
      await this.store.createBonusPeriod({ startDate, endDate });
    }
    this.store.closeCreateModal();
    this.resetModalForm();
  }

  protected onEditBonusPeriod(bonusPeriod: BonusPeriodListItem): void {
    this.editingBonusPeriod.set(bonusPeriod);
    const startDate = this.parseIsoDate(bonusPeriod.startDate);
    const endDate = bonusPeriod.endDate ? this.parseIsoDate(bonusPeriod.endDate) : null;
    this.startDate.set(startDate);
    this.endDate.set(endDate);
    this._originalStartDate.set(startDate);
    this._originalEndDate.set(endDate);
    this.store.openCreateModal();
  }

  protected async onLinkPi(bonusPeriod: BonusPeriodListItem): Promise<void> {
    this.linkingBonusPeriod.set(bonusPeriod);
    this.selectedPi.set('');
    this._originalSelectedPi.set('');
    this.hasAssignedPi.set(false);
    this.piError.set(null);
    const assignedPiId = await this.store.getAssignedPiPeriodId(bonusPeriod.id);
    if (this.linkingBonusPeriod()?.id !== bonusPeriod.id) return;
    this.selectedPi.set(assignedPiId ?? '');
    this._originalSelectedPi.set(assignedPiId ?? '');
    this.hasAssignedPi.set(!!assignedPiId);
  }

  protected onPiSelectionChange(value: string): void {
    this.selectedPi.set(value);
    this.piError.set(null);
  }

  protected async onLinkPiConfirmed(): Promise<void> {
    const linking = this.linkingBonusPeriod();
    if (!linking) return;
    const piId = this.selectedPi();
    this.piError.set(null);
    try {
      if (piId) {
        await this.store.assignPiPeriod(linking.id, piId);
      } else if (this.hasAssignedPi()) {
        await this.store.unassignPiPeriod(linking.id);
      }
    } catch (error) {
      this.piError.set(this.extractErrorMessage(error));
      return;
    }
    this.onCancelLinkPi();
  }

  protected onCancelLinkPi(): void {
    this.linkingBonusPeriod.set(null);
    this.selectedPi.set('');
    this._originalSelectedPi.set('');
    this.hasAssignedPi.set(false);
    this.piError.set(null);
  }

  protected onCancelModal(): void {
    this.store.closeCreateModal();
    this.resetModalForm();
  }

  protected onStartDateChange(date: NullableDate): void {
    this.startDate.set(date);
    this.endDate.set(this.deriveQuarterEndDate(date));
  }

  private deriveQuarterEndDate(start: NullableDate): NullableDate {
    if (!start) return null;
    const startMonth = start.getMonth();
    const quarter = BonusPeriodListComponent._VALID_QUARTERS.find(([qs]) => qs === startMonth);
    if (!quarter) return null;
    const [, endMonth] = quarter;
    const endYear = start.getFullYear() + (startMonth === 11 ? 1 : 0);
    return new Date(endYear, endMonth + 1, 0);
  }

  protected onEndDateChange(date: NullableDate): void {
    this.endDate.set(date);
  }

  protected clearFilters(): void {
    this.store.clearFilters();
    this.filterStartDate.set(null);
    this.filterEndDate.set(null);
  }

  protected onFilterStartDateChange(date: NullableDate): void {
    this.filterStartDate.set(date);
    this.store.setDateRangeStart(date);
  }

  protected onFilterEndDateChange(date: NullableDate): void {
    this.filterEndDate.set(date);
    this.store.setDateRangeEnd(date);
  }

  private resetModalForm(): void {
    this.startDate.set(null);
    this.endDate.set(null);
    this.editingBonusPeriod.set(null);
    this._originalStartDate.set(null);
    this._originalEndDate.set(null);
  }

  private parseIsoDate(iso: string): Date {
    const [year, month, day] = iso.split('T')[0].split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  private extractErrorMessage(error: unknown): string {
    if (error instanceof Error && error.message) return error.message;
    return 'Failed to assign PI period.';
  }

  private overlapsExistingBonusPeriod(start: Date, end: Date): boolean {
    const editingId = this.editingBonusPeriod()?.id;
    return this.store.bonusPeriods().some((bp) => {
      if (bp.id === editingId) return false;
      const bpStart = this.parseIsoDate(bp.startDate);
      const bpEnd = this.parseIsoDate(bp.endDate);
      return start <= bpEnd && bpStart <= end;
    });
  }
}
