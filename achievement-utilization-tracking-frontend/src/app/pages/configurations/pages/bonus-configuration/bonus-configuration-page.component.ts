import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  OnInit,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import { TableComponent, type TableColumn } from '@shared/ui-kit/table/table.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { BonusConfigurationStore } from '@store/bonus-configuration.store';
import { BonusConfigurationActionsService } from '@core/services/bonus-configuration/bonus-configuration-actions.service';
import { UserService } from '@core/services/user/user.service';
import { ADMIN_AND_STAFFING, hasRole } from '@helpers/permissions';
import {
  BONUS_CONFIG_PAGE_SIZE,
  buildCountryOptions,
  countryTitle,
  createBonusConfigColumns,
  getCurrencyCode,
  groupEntriesByCountry,
} from '@core/data/bonus-configuration.data';
import { buildPageNumbers } from '@helpers/pagination.utils';
import { AmountField } from '@core/enums/amount-field.enum';
import {
  type BonusConfigEntry,
  type FieldErrors,
  type FormRow,
  type SeniorityLevelUpdate,
} from '@core/types/bonus-configuration.types';
@Component({
  selector: 'auts-bonus-configuration-page',
  imports: [
    TableComponent,
    SpinnerComponent,
    IconComponent,
    DropdownFilterComponent,
    ButtonComponent,
  ],
  providers: [BonusConfigurationStore],
  templateUrl: './bonus-configuration-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusConfigurationPageComponent implements OnInit {
  private readonly _billableCellTpl =
    viewChild.required<TemplateRef<{ $implicit: BonusConfigEntry }>>('billableCell');
  private readonly _nonBillableCellTpl =
    viewChild.required<TemplateRef<{ $implicit: BonusConfigEntry }>>('nonBillableCell');
  private readonly _internalCellTpl =
    viewChild.required<TemplateRef<{ $implicit: BonusConfigEntry }>>('internalCell');
  private readonly _eligibilityCellTpl =
    viewChild.required<TemplateRef<{ $implicit: BonusConfigEntry }>>('eligibilityCell');

  protected readonly AmountField = AmountField;

  protected readonly store = inject(BonusConfigurationStore);
  private readonly _actions = inject(BonusConfigurationActionsService);
  private readonly _userService = inject(UserService);

  protected readonly canEditAmounts = computed(() =>
    hasRole(this._userService.role(), ADMIN_AND_STAFFING),
  );
  protected readonly isEditing = this._actions.editing;
  protected readonly isReadOnly = computed(() => !this.canEditAmounts() || !this.isEditing());

  protected readonly amountCellWrapperClass = computed(() =>
    this.isReadOnly()
      ? 'flex items-center gap-1.5 w-full'
      : 'flex items-center gap-1.5 w-full rounded-lg border border-brandDarkBlue-100 bg-brandGray-50 px-4 py-2',
  );

  protected readonly currencyCodeClass = computed(() =>
    this.isReadOnly()
      ? 'shrink-0 font-inter text-base font-normal text-brandDarkBlue'
      : 'shrink-0 font-inter text-sm text-brandDarkBlue-300',
  );

  protected readonly pageSize = BONUS_CONFIG_PAGE_SIZE;
  protected readonly currentPage = signal(1);
  protected readonly formValues = signal<Record<string, FormRow>>({});
  protected readonly formErrors = signal<Record<string, FieldErrors>>({});

  protected readonly selectedCountry = signal('');

  protected readonly countryOptions = computed(() => buildCountryOptions(this.store.entries()));

  protected readonly entriesByCountry = computed(() =>
    groupEntriesByCountry(this.store.entries(), this.selectedCountry()),
  );

  protected readonly tableColumns = computed((): TableColumn<BonusConfigEntry>[] => {
    this.isReadOnly();
    return createBonusConfigColumns(
      this._billableCellTpl(),
      this._nonBillableCellTpl(),
      this._internalCellTpl(),
      this._eligibilityCellTpl(),
    );
  });

  protected readonly totalItems = computed(() => this.store.entries().length);
  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalItems() / this.pageSize)),
  );
  protected readonly pageRangeEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize, this.totalItems()),
  );
  protected readonly pageNumbers = computed(() =>
    buildPageNumbers(this.totalPages(), this.currentPage()),
  );
  protected readonly paginatedEntries = computed((): BonusConfigEntry[] => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.store.entries().slice(start, start + this.pageSize);
  });
  protected readonly hasEntries = computed(() => this.store.entries().length > 0);

  private readonly _hasErrors = computed(() => {
    const errors = this.formErrors();
    return Object.values(errors).some((row) => Object.values(row).some(Boolean));
  });

  private readonly _dirtyChanges = computed((): SeniorityLevelUpdate[] => {
    const form = this.formValues();
    return this.store
      .entries()
      .filter((e) => {
        const row = form[e.id];
        return (
          row !== undefined &&
          (BonusConfigurationPageComponent.strToNum(row.clientBillableAmt) !==
            e.clientBillableAmt ||
            BonusConfigurationPageComponent.strToNum(row.clientNonBillableAmt) !==
              e.clientNonBillableAmt ||
            BonusConfigurationPageComponent.strToNum(row.internalApprovedAmt) !==
              e.internalApprovedAmt)
        );
      })
      .map((e) => {
        const row = form[e.id];
        return {
          id: e.id,
          clientBillableAmt: BonusConfigurationPageComponent.strToNum(row.clientBillableAmt),
          clientNonBillableAmt: BonusConfigurationPageComponent.strToNum(row.clientNonBillableAmt),
          internalApprovedAmt: BonusConfigurationPageComponent.strToNum(row.internalApprovedAmt),
        };
      });
  });

  constructor() {
    effect(() => {
      if (this._actions.saving()) return;
      const entries = this.store.entries();
      const form: Record<string, FormRow> = {};
      for (const e of entries) {
        form[e.id] = {
          clientBillableAmt: BonusConfigurationPageComponent.numToStr(e.clientBillableAmt),
          clientNonBillableAmt: BonusConfigurationPageComponent.numToStr(e.clientNonBillableAmt),
          internalApprovedAmt: BonusConfigurationPageComponent.numToStr(e.internalApprovedAmt),
        };
      }
      this.formValues.set(form);
      this.formErrors.set({});
    });

    effect(() => {
      this._actions.hasChanges.set(this._dirtyChanges().length > 0 && !this._hasErrors());
    });

    effect(() => {
      const counter = this._actions.saveCounter();
      if (counter > 0) {
        untracked(() => this.handleSave().catch(() => {}));
      }
    });

    effect(() => {
      const counter = this._actions.cancelCounter();
      if (counter > 0) {
        untracked(() => {
          this.resetForm();
          this._actions.editing.set(false);
        });
      }
    });
  }

  public ngOnInit(): void {
    this._actions.editing.set(false);
  }

  protected readonly pendingEligibilityIds = signal<ReadonlySet<string>>(new Set());

  protected async toggleEligibility(entry: BonusConfigEntry): Promise<void> {
    if (this.pendingEligibilityIds().has(entry.id)) return;
    this.pendingEligibilityIds.update((ids) => new Set(ids).add(entry.id));
    try {
      await this.store.setBonusEligible(entry.id, !entry.bonusEligible);
    } finally {
      this.pendingEligibilityIds.update((ids) => {
        const next = new Set(ids);
        next.delete(entry.id);
        return next;
      });
    }
  }

  protected startEditing(): void {
    this._actions.editing.set(true);
  }

  private async handleSave(): Promise<void> {
    const changes = this._dirtyChanges();
    if (!changes.length) return;
    if (!this.validateDirtyRows(changes) || this._hasErrors()) return;
    try {
      await this.store.saveAll(changes);
    } finally {
      this._actions.editing.set(false);
    }
  }

  private validateDirtyRows(changes: SeniorityLevelUpdate[]): boolean {
    const changedIds = new Set(changes.map((c) => c.id));
    const form = this.formValues();
    let valid = true;

    this.formErrors.update((prev) => {
      const next = { ...prev };
      for (const id of changedIds) {
        const row = form[id];
        if (!row) continue;
        const rowErrors: FieldErrors = { ...next[id] };
        for (const field of [
          AmountField.ClientBillable,
          AmountField.ClientNonBillable,
          AmountField.InternalApproved,
        ]) {
          const error = BonusConfigurationPageComponent.validateAmount(row[field]);
          if (error) {
            rowErrors[field] = error;
            valid = false;
          }
        }
        next[id] = rowErrors;
      }
      return next;
    });

    return valid;
  }

  private resetForm(): void {
    const form: Record<string, FormRow> = {};
    for (const e of this.store.entries()) {
      form[e.id] = {
        clientBillableAmt: BonusConfigurationPageComponent.numToStr(e.clientBillableAmt),
        clientNonBillableAmt: BonusConfigurationPageComponent.numToStr(e.clientNonBillableAmt),
        internalApprovedAmt: BonusConfigurationPageComponent.numToStr(e.internalApprovedAmt),
      };
    }
    this.formValues.set(form);
    this.formErrors.set({});
  }

  protected updateAmountField(id: string, field: AmountField, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.formValues.update((prev) => {
      const row: FormRow = prev[id] ?? {
        clientBillableAmt: '',
        clientNonBillableAmt: '',
        internalApprovedAmt: '',
      };
      return { ...prev, [id]: { ...row, [field]: value } };
    });

    const error = BonusConfigurationPageComponent.validateAmount(value);
    this.formErrors.update((prev) => {
      const row = { ...prev[id] };
      if (error) {
        row[field] = error;
      } else {
        delete row[field];
      }
      return { ...prev, [id]: row };
    });
  }

  protected getFormValue(id: string, field: AmountField): string {
    return this.formValues()[id]?.[field] ?? '';
  }

  protected getFieldError(id: string, field: AmountField): string | null {
    return this.formErrors()[id]?.[field] ?? null;
  }

  protected readonly getCurrencyCode = getCurrencyCode;
  protected readonly countryTitle = countryTitle;

  protected onPrevPage(): void {
    if (this.currentPage() > 1) this.currentPage.update((p) => p - 1);
  }

  protected onNextPage(): void {
    if (this.currentPage() < this.totalPages()) this.currentPage.update((p) => p + 1);
  }

  protected onPageClick(page: number): void {
    this.currentPage.set(page);
  }

  private static numToStr(n: number | null): string {
    return n === null ? '' : String(n);
  }

  private static strToNum(s: string): number | null {
    if (!s.trim()) return null;
    const n = Number.parseFloat(s);
    return Number.isNaN(n) ? null : n;
  }

  private static validateAmount(s: string): string | null {
    const trimmed = s.trim();
    if (!trimmed) return 'This field is required';

    const n = Number(trimmed);
    if (Number.isNaN(n)) return 'Enter a valid number';
    if (n < 0) return 'Amount cannot be negative';
    if (!Number.isInteger(n)) return 'Amount must be a whole number';
    if (n > 99_999_999) return 'Amount cannot exceed 99,999,999';

    return null;
  }
}
