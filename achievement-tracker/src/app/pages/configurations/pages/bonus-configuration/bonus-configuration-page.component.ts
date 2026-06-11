import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  OnInit,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { TableComponent, type TableColumn } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { BonusConfigurationStore } from '@store/bonus-configuration.store';
import { BonusConfigurationActionsService } from '@core/services/bonus-configuration/bonus-configuration-actions.service';
import {
  BONUS_CONFIG_PAGE_SIZE,
  createBonusConfigColumns,
} from '@core/data/bonus-configuration.data';
import { buildPageNumbers } from '@helpers/pagination.utils';
import type {
  AmountField,
  BonusConfigEntry,
  SeniorityLevelUpdate,
} from '@core/types/bonus-configuration.types';

type FormRow = {
  clientBillableAmt: string;
  clientNonBillableAmt: string;
  internalApprovedAmt: string;
};
type FieldErrors = Partial<Record<AmountField, string>>;

@Component({
  selector: 'auts-bonus-configuration-page',
  imports: [
    TableComponent,
    PaginationComponent,
    SpinnerComponent,
    EmptyStateComponent,
    IconComponent,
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

  protected readonly store = inject(BonusConfigurationStore);
  private readonly actions = inject(BonusConfigurationActionsService);

  protected readonly pageSize = BONUS_CONFIG_PAGE_SIZE;
  protected readonly currentPage = signal(1);
  protected readonly formValues = signal<Record<string, FormRow>>({});
  protected readonly formErrors = signal<Record<string, FieldErrors>>({});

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
        const row = form[e.id] as FormRow;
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
      if (counter > 0) void this.handleSave();
    });
  }

  public ngOnInit(): void {
    void this.store.load();
  }

  private async handleSave(): Promise<void> {
    const changes = this.dirtyChanges();
    if (!changes.length || this.hasErrors()) return;
    await this.store.saveAll(changes);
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
    return n !== null ? String(n) : '';
  }

  private static strToNum(s: string): number | null {
    if (!s.trim()) return null;
    const n = parseFloat(s);
    return isNaN(n) ? null : n;
  }

  private static validateAmount(s: string): string | null {
    const trimmed = s.trim();
    if (!trimmed) return null;

    const n = parseFloat(trimmed);
    if (isNaN(n)) return 'Must be a valid number';
    if (n <= 0) return 'Must be greater than 0';
    if (n > 99_999_999.99) return 'Cannot exceed 99,999,999.99';

    const dotIdx = trimmed.indexOf('.');
    if (dotIdx !== -1 && trimmed.length - dotIdx - 1 > 2) {
      return 'Maximum 2 decimal places allowed';
    }

    return null;
  }
}
