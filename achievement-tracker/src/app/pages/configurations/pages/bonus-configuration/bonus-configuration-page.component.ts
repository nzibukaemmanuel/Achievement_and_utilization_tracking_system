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
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { BonusConfigurationStore } from '@store/bonus-configuration.store';
import { BonusConfigurationActionsService } from '@core/services/bonus-configuration/bonus-configuration-actions.service';
import {
  BONUS_CONFIG_PAGE_SIZE,
  COUNTRY_CURRENCY,
  COUNTRY_DISPLAY_NAME,
  createBonusConfigColumns,
} from '@core/data/bonus-configuration.data';
import { buildPageNumbers } from '@helpers/pagination.utils';
import { AmountField } from '@core/enums/amount-field.enum';
import {
  type BonusConfigEntry,
  type FieldErrors,
  type FormRow,
  type SeniorityLevelUpdate,
} from '@core/types/bonus-configuration.types';
import { SeniorityLevel } from '@core/types/seniority-level.types';
import type { FilterOption } from '@core/types/filter-option.types';

@Component({
  selector: 'auts-bonus-configuration-page',
  imports: [
    TableComponent,
    SpinnerComponent,
    EmptyStateComponent,
    IconComponent,
    DropdownFilterComponent,
  ],
  providers: [BonusConfigurationStore],
  templateUrl: './bonus-configuration-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusConfigurationPageComponent implements OnInit {
  private readonly billableCellTpl =
    viewChild.required<TemplateRef<{ $implicit: BonusConfigEntry }>>('billableCell');
  private readonly nonBillableCellTpl =
    viewChild.required<TemplateRef<{ $implicit: BonusConfigEntry }>>('nonBillableCell');
  private readonly internalCellTpl =
    viewChild.required<TemplateRef<{ $implicit: BonusConfigEntry }>>('internalCell');

  protected readonly AmountField = AmountField;

  protected readonly store = inject(BonusConfigurationStore);
  private readonly actions = inject(BonusConfigurationActionsService);

  protected readonly pageSize = BONUS_CONFIG_PAGE_SIZE;
  protected readonly currentPage = signal(1);
  protected readonly formValues = signal<Record<string, FormRow>>({});
  protected readonly formErrors = signal<Record<string, FieldErrors>>({});

  protected readonly selectedCountry = signal('');

  protected readonly countryOptions = computed((): FilterOption[] => {
    const countries = [
      ...new Set(
        this.store
          .entries()
          .map((e) => e.country)
          .filter((c): c is string => c !== null),
      ),
    ].sort();
    return [
      { value: '', label: 'All Countries' },
      ...countries.map((c) => ({ value: c, label: COUNTRY_DISPLAY_NAME[c] ?? c })),
    ];
  });

  protected readonly entriesByCountry = computed(
    (): { country: string; entries: BonusConfigEntry[] }[] => {
      const entries = this.store.entries();
      const selected = this.selectedCountry();

      const countryMap = new Map<string, BonusConfigEntry[]>();
      for (const e of entries) {
        const key = e.country ?? 'UNKNOWN';
        if (!countryMap.has(key)) countryMap.set(key, []);
        countryMap.get(key)!.push(e);
      }

      const allKeys = [...countryMap.keys()].sort();
      const visibleKeys = selected ? allKeys.filter((k) => k === selected) : allKeys;

      return visibleKeys.map((country) => ({
        country,
        entries: countryMap.get(country) ?? [],
      }));
    },
  );

  protected readonly tableColumns = computed((): TableColumn<BonusConfigEntry>[] =>
    createBonusConfigColumns(
      this.billableCellTpl(),
      this.nonBillableCellTpl(),
      this.internalCellTpl(),
    ),
  );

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

  private readonly hasErrors = computed(() => {
    const errors = this.formErrors();
    return Object.values(errors).some((row) => Object.values(row).some(Boolean));
  });

  private readonly dirtyChanges = computed((): SeniorityLevelUpdate[] => {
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
    // Reinitialise form whenever entries load or refresh after save
    effect(() => {
      if (this.actions.saving()) return;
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

    // Keep shell Save button state in sync — disabled when there are validation errors
    effect(() => {
      this.actions.hasChanges.set(this.dirtyChanges().length > 0 && !this.hasErrors());
    });

    // Respond to shell Save button clicks
    effect(() => {
      const counter = this.actions.saveCounter();
      if (counter > 0) {
        untracked(() => this.handleSave().catch(() => {}));
      }
    });

    // Respond to shell Cancel button clicks — reset form to last saved values
    effect(() => {
      const counter = this.actions.cancelCounter();
      if (counter > 0) {
        untracked(() => this.resetForm());
      }
    });
  }

  public ngOnInit(): void {
    this.store.load().catch(() => {});
  }

  private async handleSave(): Promise<void> {
    const changes = this.dirtyChanges();
    if (!changes.length) return;
    if (!this.validateDirtyRows(changes) || this.hasErrors()) return;
    await this.store.saveAll(changes);
  }

  private validateDirtyRows(changes: SeniorityLevelUpdate[]): boolean {
    const changedIds = new Set(changes.map((c) => c.id));
    const form = this.formValues();
    const entries = this.store.entries();
    let valid = true;

    this.formErrors.update((prev) => {
      const next = { ...prev };
      for (const id of changedIds) {
        const row = form[id];
        if (!row) continue;
        const entry = entries.find((e) => e.id === id);
        const rowErrors: FieldErrors = { ...next[id] };
        for (const field of [
          AmountField.ClientBillable,
          AmountField.ClientNonBillable,
          AmountField.InternalApproved,
        ]) {
          if (field === AmountField.ClientNonBillable && entry && this.isNonBillableLocked(entry))
            continue;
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

  protected isNonBillableLocked(entry: BonusConfigEntry): boolean {
    return entry.name === SeniorityLevel.Expert || entry.name === SeniorityLevel.Principal;
  }

  protected updateAmountField(id: string, field: AmountField, event: Event): void {
    const entry = this.store.entries().find((e) => e.id === id);
    if (field === AmountField.ClientNonBillable && entry && this.isNonBillableLocked(entry)) return;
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

  protected getCurrencyCode(country: string | null): string {
    return country ? (COUNTRY_CURRENCY[country] ?? '') : '';
  }

  protected countryTitle(country: string): string {
    const currency = COUNTRY_CURRENCY[country];
    const label = COUNTRY_DISPLAY_NAME[country] ?? country;
    return currency ? `${label}- ${currency}` : label;
  }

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
