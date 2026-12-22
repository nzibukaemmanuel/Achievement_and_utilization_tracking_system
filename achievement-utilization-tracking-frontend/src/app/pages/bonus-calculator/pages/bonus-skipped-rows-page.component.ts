import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  TemplateRef,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ClockItService } from '@core/services/resources/clock-it.service';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { DatePickerComponent } from '@shared/ui-kit/date-picker/date-picker.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TabNavComponent } from '@shared/ui-kit/tab-nav/tab-nav.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { BonusSkipsStore } from '@store/bonus-skips.store';
import {
  ALL_SKIPS_TAB,
  BONUS_SKIP_REASONS,
  SKIP_BILLABILITY_OPTIONS,
  formatSkipDates,
  type BonusSkipGroup,
  type SkipTabValue,
} from '@helpers/bonus-skips.utils';
import { fromLocalIsoDate, toLocalIsoDate } from '@helpers/date.utils';
import type { TabItem } from '@core/types/tab-nav.types';
import type { TableColumn } from '@core/types/table.types';

const BONUS_CALCULATOR_PATH = '/bonus-calculator';
/** Shown in a cell that has nothing to show. */
const EMPTY_CELL = '—';

/** Every row the last bonus calculation left out, with why and what to do about it. */
@Component({
  selector: 'auts-bonus-skipped-rows-page',
  imports: [
    ButtonComponent,
    SearchBarComponent,
    DatePickerComponent,
    DropdownFilterComponent,
    IconComponent,
    SpinnerComponent,
    TabNavComponent,
    TableComponent,
    PaginationComponent,
  ],
  providers: [ClockItService, BonusSkipsStore],
  templateUrl: './bonus-skipped-rows-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusSkippedRowsPageComponent implements OnInit {
  protected readonly store = inject(BonusSkipsStore);

  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);

  private readonly _reasonTpl =
    viewChild.required<TemplateRef<{ $implicit: BonusSkipGroup }>>('reasonTpl');

  protected readonly backPath = BONUS_CALCULATOR_PATH;
  /** What the Bonus Calculation page had on screen when it sent the user here, handed back as is. */
  protected readonly returnQuery = this._route.snapshot.queryParams;
  protected readonly billabilityOptions = SKIP_BILLABILITY_OPTIONS;

  /** The reason tabs, which follow the reasons the period's skipped rows actually have. */
  protected readonly tabItems = computed((): TabItem[] =>
    this.store.tabs().map((tab) => ({ label: tab.label, value: tab.value })),
  );

  protected selectTab(value: string): void {
    this.store.setActiveTab(value as SkipTabValue);
  }

  /**
   * The columns follow the data. The All tab shows the Reason column, which carries the detail in
   * brackets. A reason tab already says why, so it shows a Detail column instead, only when a row
   * has one. Dates shows only when a row on screen names a month.
   */
  protected readonly columns = computed((): TableColumn<BonusSkipGroup>[] => {
    const rows = this.store.filteredGroups();
    const columns: TableColumn<BonusSkipGroup>[] = [
      { kind: 'text', header: 'Employee', cell: (group) => group.employee },
      { kind: 'text', header: 'Project', cell: (group) => group.project },
    ];
    if (this.store.activeTab() === ALL_SKIPS_TAB) {
      columns.push({
        kind: 'template',
        header: 'Reason',
        templateRef: this._reasonTpl(),
        colWidth: 'w-2/5',
      });
    } else if (rows.some((group) => group.detail)) {
      columns.push({
        kind: 'text',
        header: 'Detail',
        cell: (group) => group.detail ?? EMPTY_CELL,
      });
    }
    if (rows.some((group) => group.months.length > 0)) {
      columns.push({
        kind: 'text',
        header: 'Dates',
        cell: (group) => formatSkipDates(group.months) ?? EMPTY_CELL,
      });
    }
    return columns;
  });

  /** What to do about the rows of the active tab. Null on the all tab, where each row says its own. */
  protected readonly tabHint = computed(() => {
    const tab = this.store.activeTab();
    return tab === ALL_SKIPS_TAB ? null : BONUS_SKIP_REASONS[tab].hint;
  });

  /** The dates the re-sync covers, as the date pickers show them. */
  protected readonly syncFromDate = computed(() => {
    const from = this.store.syncRange()?.from;
    return from ? fromLocalIsoDate(from) : null;
  });

  protected readonly syncToDate = computed(() => {
    const to = this.store.syncRange()?.to;
    return to ? fromLocalIsoDate(to) : null;
  });

  protected pickSyncFrom(date: Date | null): void {
    this.store.setSyncFrom(date ? toLocalIsoDate(date) : null);
  }

  protected pickSyncTo(date: Date | null): void {
    this.store.setSyncTo(date ? toLocalIsoDate(date) : null);
  }

  protected readonly resyncLabel = computed(() =>
    this.store.activeTab() === ALL_SKIPS_TAB
      ? 'Re-sync Clock-IT hours for every row with none'
      : 'Re-sync Clock-IT hours for these rows',
  );

  protected readonly emptyMessage = computed(() =>
    this.store.isFiltering() ? 'No skipped rows match.' : 'No rows were skipped in this period.',
  );

  public ngOnInit(): void {
    const bonusPeriodId = this._route.snapshot.paramMap.get('bonusPeriodId');
    if (!bonusPeriodId) {
      void this._router.navigate([BONUS_CALCULATOR_PATH]);
      return;
    }
    void this.store.load(bonusPeriodId);
  }
}
