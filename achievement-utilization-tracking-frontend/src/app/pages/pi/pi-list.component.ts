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
import { ConfirmationModalComponent } from '@shared/components/confirmation-modal/confirmation-modal.component';
import { DatePickerComponent } from '@shared/ui-kit/date-picker/date-picker.component';
import { CheckboxDropdownComponent } from '@shared/components/checkbox-dropdown/checkbox-dropdown.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TableColumn, TableRowAction, TableStatusConfig } from '@core/types/table.types';
import type { Pi } from '@core/types/pi.types';
import { FrameworkRemovalBlockedError } from '@core/services/pi/pi.service';
import { PiStore } from '@store/pi.store';
import {
  MULTI_FRAMEWORK_PER_PI_ENABLED,
  PI_STATUS_LABELS,
  STATUS_OPTIONS,
} from '@core/data/pi.data';
import { formatDateShort } from '@helpers/date.utils';
import {
  normalizePiCode,
  validatePiCodeFormat,
  createDuplicatePiCodeValidator,
} from '@helpers/pi-code.validators';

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
    CheckboxDropdownComponent,
    ConfirmDeleteModalComponent,
    ConfirmationModalComponent,
    HasRoleDirective,
    SpinnerComponent,
  ],
  providers: [PiStore],
  templateUrl: './pi-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:click)': 'onDocumentClick($event)' },
})
export class PiListComponent {
  private readonly _router = inject(Router);
  private readonly _userService = inject(UserService);
  protected readonly store = inject(PiStore);
  protected readonly statusOptions = STATUS_OPTIONS;
  protected readonly startDate = signal<NullableDate>(null);
  protected readonly endDate = signal<NullableDate>(null);
  protected readonly selectedFramework = signal('');
  // Additional frameworks beyond the primary `selectedFramework` (multi-framework mode only).
  protected readonly extraFrameworkIds = signal<readonly string[]>([]);
  protected readonly multiFrameworkEnabled = signal(MULTI_FRAMEWORK_PER_PI_ENABLED);
  protected readonly code = signal('');
  protected readonly codeTouched = signal(false);
  protected readonly editingPi = signal<Pi | null>(null);
  protected readonly adminAndDc = ADMIN_AND_DELIVERY_COACH;

  private readonly _canManagePi = computed(() =>
    hasRole(this._userService.role(), ADMIN_AND_DELIVERY_COACH),
  );

  protected readonly modalTitle = computed(() => (this.editingPi() ? 'Edit PI' : 'Create new PI'));

  // Only active frameworks can be assigned, but a PI keeps showing the framework it already has
  // even if that framework has since been deactivated.
  protected readonly frameworkOptions = computed(() => {
    const options = this.store.frameworkOptions();
    const selected = this.selectedFramework();
    if (!selected || options.some((o) => o.value === selected)) return options;
    const current = this.store.allFrameworkOptions().find((o) => o.value === selected);
    return current ? [...options, current] : options;
  });

  protected readonly frameworkItems = computed(() =>
    this.frameworkOptions().map((o) => ({ id: o.value, name: o.label })),
  );

  protected readonly selectedFrameworkIds = computed(
    () =>
      new Set(
        [this.selectedFramework(), ...this.extraFrameworkIds()].filter((id) => id.length > 0),
      ),
  );

  protected readonly frameworkTriggerLabel = computed(() => {
    const names = this.frameworkItems()
      .filter((item) => this.selectedFrameworkIds().has(item.id))
      .map((item) => item.name);
    return names.length ? names.join(', ') : 'Select frameworks';
  });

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

  // Frameworks the backend refused to remove because projects in this PI still use them.
  protected readonly removalBlockedIds = signal<readonly string[]>([]);

  protected readonly removalBlockedError = computed<string | null>(() => {
    const ids = this.removalBlockedIds();
    if (ids.length === 0) return null;
    const labels = new Map(this.store.allFrameworkOptions().map((o) => [o.value, o.label]));
    const names = ids.map((id) => labels.get(id) ?? `Framework ${id}`).join(', ');
    return `Can't remove ${names}: still assigned to projects in this PI. Keep ${
      ids.length > 1 ? 'them' : 'it'
    } selected, or unassign the projects first.`;
  });

  protected readonly periodError = computed<string | null>(() => this.dateError());

  protected readonly finalizeConfirmMessage =
    "Once finalized, this PI's data including objectives, capacity and assignments will be locked and can no longer be edited. This action cannot be undone.";

  protected readonly codeFormatError = computed<string | null>(() =>
    validatePiCodeFormat(this.code()),
  );

  protected readonly codeDuplicateError = computed<string | null>(() => {
    if (this.codeFormatError()) return null;
    const validator = createDuplicatePiCodeValidator(
      this.store.piPeriods().map((pi) => pi.code),
      this.editingPi()?.code,
    );
    return validator(this.code());
  });

  protected readonly codeError = computed<string | null>(() =>
    this.codeTouched() ? (this.codeFormatError() ?? this.codeDuplicateError()) : null,
  );

  protected readonly isCreatePiValid = computed(
    () =>
      !!this.startDate() &&
      !!this.endDate() &&
      !!this.selectedFramework() &&
      !this.periodError() &&
      !this.frameworkError() &&
      !this.codeFormatError() &&
      !this.codeDuplicateError(),
  );

  protected readonly columns: readonly TableColumn<Pi>[] = [
    { header: 'Name', cell: (pi) => pi.code },
    { header: 'Start Date', cell: (pi) => formatDateShort(pi.startDate) },
    { header: 'End Date', cell: (pi) => (pi.endDate ? formatDateShort(pi.endDate) : '—') },
  ];

  protected readonly rowActions = computed((): readonly TableRowAction<Pi>[] => [
    {
      label: 'View',
      handler: (pi) => void this._router.navigate(['/pi', pi.id]),
    },
    {
      label: 'Edit',
      handler: (pi) => this.onEditPi(pi),
      show: (pi) => pi.status !== 'COMPLETED' && this._canManagePi(),
    },
    {
      label: 'Activate',
      handler: (pi) => void this.store.activate(pi),
      show: (pi) => pi.status === 'UPCOMING' && this._canManagePi(),
    },
    {
      label: 'Deactivate',
      handler: (pi) => void this.store.deactivate(pi),
      show: (pi) => pi.status === 'ONGOING' && this._canManagePi(),
    },
    {
      label: 'Finalize',
      handler: (pi) => this.store.openFinalizeConfirm(pi),
      show: (pi) => pi.status === 'COMPUTING' && this._canManagePi(),
    },
    {
      label: 'Delete',
      handler: (pi) => this.store.openDeleteConfirm(pi),
      show: (pi) => pi.status === 'UPCOMING' && this._canManagePi(),
      danger: true,
    },
  ]);

  protected readonly statusConfig: TableStatusConfig<Pi> = {
    value: (pi) => PI_STATUS_LABELS[pi.status] ?? pi.status,
    activeValue: 'Ongoing',
    activeClasses: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
    inactiveClasses: 'bg-brandGray-50 border-brandGray-100 text-brandGray-800',
    classesMap: {
      Ongoing: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
      Upcoming: 'bg-brandOrange-50 border-brandOrange-100 text-brandOrange-800',
      Computing: 'bg-lightBlue-50 border-lightBlue-100 text-lightBlue-800',
      Completed: 'bg-brandDarkBlue-50 border-brandDarkBlue-100 text-brandDarkBlue-800',
    },
  };

  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown]')) {
      this.store.closeMenu();
    }
  }

  protected async onCreatePiConfirmed(): Promise<void> {
    const editing = this.editingPi();
    const input = {
      code: normalizePiCode(this.code()),
      startDate: this.startDate(),
      endDate: this.endDate(),
      scoringFrameworkIds: [...this.selectedFrameworkIds()],
    };
    if (editing) {
      try {
        await this.store.updatePi(editing.id, input);
      } catch (error: unknown) {
        if (!(error instanceof FrameworkRemovalBlockedError)) throw error;
        this.removalBlockedIds.set(error.frameworkIds);
        return;
      }
    } else {
      await this.store.createPi(input);
    }
    this.store.closeCreateModal();
    this.resetModalForm();
  }

  protected async onEditPi(pi: Pi): Promise<void> {
    this.editingPi.set(pi);
    this.code.set(pi.code);
    this.codeTouched.set(false);
    this.startDate.set(this.parseIsoDate(pi.startDate));
    this.endDate.set(pi.endDate ? this.parseIsoDate(pi.endDate) : null);
    this.selectedFramework.set('');
    this.extraFrameworkIds.set([]);
    const full = await this.store.getById(pi.id);
    if (this.editingPi()?.id !== pi.id) return;
    const [first = '', ...rest] = (full.scoringFrameworks ?? []).map((f) => f.id);
    this.selectedFramework.set(first);
    this.extraFrameworkIds.set(rest);
    this.store.openCreateModal();
  }

  protected onFrameworksApplied(ids: Set<string>): void {
    const [primary = '', ...extras] = [...ids];
    this.removalBlockedIds.set([]);
    this.selectedFramework.set(primary);
    this.extraFrameworkIds.set(extras);
  }

  protected onCancelModal(): void {
    this.store.closeCreateModal();
    this.resetModalForm();
  }

  protected onStartDateChange(date: NullableDate): void {
    this.startDate.set(date);
  }

  protected onEndDateChange(date: NullableDate): void {
    this.endDate.set(date);
  }

  protected onCodeInput(event: Event): void {
    this.code.set(normalizePiCode((event.target as HTMLInputElement).value));
    this.codeTouched.set(true);
  }

  private resetModalForm(): void {
    this.startDate.set(null);
    this.endDate.set(null);
    this.selectedFramework.set('');
    this.extraFrameworkIds.set([]);
    this.removalBlockedIds.set([]);
    this.code.set('');
    this.codeTouched.set(false);
    this.editingPi.set(null);
  }

  private parseIsoDate(iso: string): Date {
    const [year, month, day] = iso.split('T')[0].split('-').map(Number);
    return new Date(year, month - 1, day);
  }
}
