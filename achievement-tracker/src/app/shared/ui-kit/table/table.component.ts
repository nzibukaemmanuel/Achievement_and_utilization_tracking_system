import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  TemplateRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IconComponent, IconName } from '@shared/ui-kit/icon/icon.component';
import { NumericOnlyDirective } from '@core/directives/numeric-only.directive';
import { TableGroupCellDirective } from '@core/directives/table-group-cell.directive';
import {
  GroupedDynamicDetail,
  TableColumn,
  TableGroup,
  TableRowAction,
  TableStatusConfig,
} from '@core/types/table.types';

export type { GroupedDynamicDetail, TableColumn, TableGroup, TableRowAction, TableStatusConfig };

@Component({
  selector: 'auts-table',
  imports: [
    IconComponent,
    FormsModule,
    NgTemplateOutlet,
    NumericOnlyDirective,
    TableGroupCellDirective,
  ],
  templateUrl: './table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableComponent<T extends { id: string }> {
  public readonly items = input<readonly T[]>([]);
  /** When provided, renders grouped rows with expand/collapse for each group's extras. */
  public readonly groups = input<readonly TableGroup<T>[] | null>(null);
  /** Zero-based column index where the expand/collapse badge appears in grouped mode. Defaults to 0. */
  public readonly groupBadgeColumnIndex = input<number>(0);
  /** When true, never renders the expand/collapse badge in grouped mode, regardless of clickable. */
  public readonly hideGroupExpandBadge = input<boolean>(false);
  public readonly columns = input<readonly TableColumn<T>[]>([]);
  /** When provided, renders the grouped-dynamic variant (dynamic columns, group headers, subtotals, grand total). */
  public readonly groupedDetail = input<GroupedDynamicDetail | null>(null);
  /** Formats numeric cell values in the grouped-dynamic variant. */
  public readonly groupedFormatValue = input<(v: number) => string>((v) => String(Math.round(v)));
  /** Header for the grouped-dynamic variant's trailing total column. */
  public readonly groupedTotalHeader = input<string>('PI TOTAL');
  public readonly rowActions = input<readonly TableRowAction<T>[]>([]);
  public readonly statusConfig = input<TableStatusConfig<T> | null>(null);
  public readonly openMenuId = input<string | null>(null);
  public readonly editingRowId = input<string | null>(null);
  public readonly editPlaceholder = input<string>('');
  /** When true, rows show a pointer cursor, hover highlight, and emit rowClick. */
  public readonly clickable = input<boolean>(false);
  /** When true, adds a bottom border to each <th> element. */
  public readonly headerBorder = input<boolean>(false);
  /** When set, the matching row gets a bg-brandGray-50 highlight (e.g. while a dropdown is open). */
  public readonly rowHighlightId = input<string | null>(null);
  /** When set, renders a titled header bar above the table. */
  public readonly title = input<string>('');
  /** When items is empty, shows this message spanning all columns. */
  public readonly emptyMessage = input<string>('');
  /** When provided, renders an extra footer row. Each string maps to a column cell; empty string = blank cell. */
  public readonly footerCells = input<readonly string[] | null>(null);
  /** When true, footer row cells are rendered in bold. */
  public readonly footerBold = input<boolean>(false);
  /** When true, wraps the table in overflow-x-auto and sizes columns from their colWidth instead of filling the container. */
  public readonly scrollable = input<boolean>(false);
  /** When provided, renders a full-width expansion row below the matching item. */
  public readonly expandRowTemplate = input<TemplateRef<{ $implicit: T }> | null>(null);
  /** The id of the currently expanded row. Pair with expandRowTemplate. */
  public readonly expandedRowId = input<string | null>(null);

  /** When true, uses compact padding and font sizes (px-3/py-2, text-sm cells). */
  public readonly compact = input<boolean>(false);
  /** When true, centres the Actions column header and ellipsis button. */
  public readonly centerActions = input<boolean>(false);
  /** When true, renders a narrow chevron-right column at the end of each row. Pair with clickable. */
  public readonly showChevron = input<boolean>(false);
  /** When provided, rows with returned messages get error styling and an error detail row below them. */
  public readonly rowErrorConfig = input<((item: T) => string[] | null) | null>(null);
  /** When provided, rows returning true get success (green) styling — useful for highlighting valid rows alongside error rows. */
  public readonly rowSuccessConfig = input<((item: T) => boolean) | null>(null);

  /** When true, prepends a checkbox column for multi-row selection. */
  public readonly selectable = input<boolean>(false);
  /** The currently selected item IDs (full set, across all pages). */
  public readonly selectedIds = input<readonly string[]>([]);
  /** IDs that cannot be selected (checkbox shown as disabled). */
  public readonly disabledIds = input<readonly string[]>([]);

  public readonly menuToggle = output<string>();
  public readonly menuClose = output<void>();
  public readonly cellEdit = output<{ id: string; value: string }>();
  public readonly cellEditCommit = output<void>();
  public readonly rowClick = output<T>();
  /** Emits the full new selected-IDs array after any checkbox interaction. */
  public readonly selectionChange = output<string[]>();

  protected readonly totalColumnCount = computed(() => {
    const gd = this.groupedDetail();
    if (gd) return gd.monthHeaders.length + 2;
    return (
      this.columns().length +
      (this.statusConfig() ? 1 : 0) +
      (this.rowActions().length ? 1 : 0) +
      (this.selectable() ? 1 : 0) +
      (this.showChevron() ? 1 : 0)
    );
  });

  protected readonly selectedIdsSet = computed(() => new Set(this.selectedIds()));
  protected readonly disabledIdsSet = computed(() => new Set(this.disabledIds()));

  protected readonly allPageSelected = computed(() => {
    const ids = this.selectedIdsSet();
    const disabled = this.disabledIdsSet();
    const pageItems = this.items().filter((item) => !disabled.has(item.id));
    return pageItems.length > 0 && pageItems.every((item) => ids.has(item.id));
  });

  protected readonly somePageSelected = computed(() => {
    const ids = this.selectedIdsSet();
    const disabled = this.disabledIdsSet();
    const pageItems = this.items().filter((item) => !disabled.has(item.id));
    return pageItems.some((item) => ids.has(item.id)) && !this.allPageSelected();
  });

  protected readonly expandedGroupId = signal<string | null>(null);

  protected readonly menuPosition = signal<{
    top: number | null;
    bottom: number | null;
    left: number;
  }>({ top: 0, bottom: null, left: 0 });

  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect(() => {
      this.groups();
      this.expandedGroupId.set(null);
    });

    const onScroll = (): void => {
      if (this.openMenuId() !== null) this.menuClose.emit();
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    this.destroyRef.onDestroy(() => document.removeEventListener('scroll', onScroll, true));

    const onDocumentClick = (event: Event): void => {
      if (this.openMenuId() === null) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('[data-dropdown]')) return;
      this.menuClose.emit();
    };
    document.addEventListener('click', onDocumentClick);
    this.destroyRef.onDestroy(() => document.removeEventListener('click', onDocumentClick));
  }

  protected onSelectionToggle(id: string, event: Event): void {
    event.stopPropagation();
    if (this.disabledIdsSet().has(id)) return;
    const current = this.selectedIds();
    const newSelected = current.includes(id) ? current.filter((i) => i !== id) : [...current, id];
    this.selectionChange.emit(newSelected);
  }

  protected onSelectAll(): void {
    const disabled = this.disabledIdsSet();
    const pageIds = this.items()
      .filter((i) => !disabled.has(i.id))
      .map((i) => i.id);
    const current = this.selectedIds();
    if (this.allPageSelected()) {
      this.selectionChange.emit(current.filter((id) => !pageIds.includes(id)));
    } else {
      const newSelected = [...current];
      for (const id of pageIds) {
        if (!newSelected.includes(id)) newSelected.push(id);
      }
      this.selectionChange.emit(newSelected);
    }
  }

  protected toggleGroup(groupId: string, event: Event): void {
    event.stopPropagation();
    this.expandedGroupId.update((c) => (c === groupId ? null : groupId));
  }

  /** When clickable, a group row emits rowClick with its primary item; otherwise it toggles its extras. */
  protected onGroupRowClick(group: TableGroup<T>): void {
    if (this.clickable()) {
      this.rowClick.emit(group.primary);
      return;
    }
    if (!this.hideGroupExpandBadge() && group.extras.length > 0) {
      this.expandedGroupId.update((c) => (c === group.groupId ? null : group.groupId));
    }
  }

  protected getGroupRowClasses(group: TableGroup<T>): string {
    const base = 'border-t border-brandDarkBlue-50';
    const height = this.compact() ? '' : ' h-20';
    if (this.clickable() || (!this.hideGroupExpandBadge() && group.extras.length > 0)) {
      return `${base}${height} cursor-pointer transition-colors hover:bg-brandGray-50`;
    }
    return `${base}${height}`;
  }

  protected columnHeaderFirst(header: string): string {
    const parts = header.split(' ');
    return parts.slice(0, Math.ceil(parts.length / 2)).join(' ');
  }

  protected columnHeaderSecond(header: string): string {
    const parts = header.split(' ');
    return parts.slice(Math.ceil(parts.length / 2)).join(' ');
  }

  protected trackById(_index: number, item: T): string {
    return item.id;
  }

  protected getStatusClasses(item: T): string {
    const config = this.statusConfig();
    if (!config) return '';
    const label = config.value(item);
    if (config.classesMap) return config.classesMap[label] ?? config.inactiveClasses;
    return label === config.activeValue ? config.activeClasses : config.inactiveClasses;
  }

  protected visibleActions(item: T): readonly TableRowAction<T>[] {
    return this.rowActions().filter((a) => !a.show || a.show(item));
  }

  protected onMenuToggle(id: string, event: MouseEvent): void {
    event.stopPropagation();
    const btn = event.currentTarget as HTMLElement;
    const rect = btn.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 160;
    this.menuPosition.set({
      top: openUp ? null : rect.bottom + 4,
      bottom: openUp ? window.innerHeight - rect.top + 4 : null,
      left: rect.left,
    });
    this.menuToggle.emit(id);
  }

  protected onRowClick(item: T): void {
    if (this.clickable() || this.expandRowTemplate()) this.rowClick.emit(item);
  }

  protected readonly outerClass = computed(() => {
    if (this.groupedDetail()) return 'flex flex-col gap-4';
    const base = 'rounded-lg border border-brandDarkBlue-50 bg-brandBase-50';
    return this.compact() ? `${base} max-h-80 overflow-y-auto` : `${base} overflow-hidden`;
  });

  protected getRowErrors(item: T): string[] | null {
    const config = this.rowErrorConfig();
    if (!config) return null;
    const msgs = config(item);
    return msgs?.length ? msgs : null;
  }

  protected getRowClasses(item: T): string {
    const parts = ['border-t border-brandDarkBlue-50'];
    if (!this.compact()) parts.push('h-20');
    if (this.getRowErrors(item)) {
      parts.push('bg-brandError-50');
    } else if (this.rowSuccessConfig()?.(item)) {
      parts.push('bg-brandSuccess-50');
    } else {
      if (this.clickable() || this.expandRowTemplate()) {
        parts.push('cursor-pointer transition-colors hover:bg-brandGray-50');
      }
      if (this.rowHighlightId() !== null && this.rowHighlightId() === item.id) {
        parts.push('bg-brandGray-50');
      }
    }
    return parts.join(' ');
  }

  protected getCellClass(item: T, col?: TableColumn<T>): string {
    let color = 'text-brandDarkBlue';
    if (this.getRowErrors(item)) color = 'text-brandError-700';
    else if (this.rowSuccessConfig()?.(item)) color = 'text-brandSuccess-700';
    const base = this.compact()
      ? `whitespace-nowrap px-3 py-2 font-inter text-sm ${color}`
      : `px-4 py-4 font-inter text-base ${color}`;
    const extra = col?.cellClass?.(item);
    return extra ? `${base} ${extra}` : base;
  }

  protected getHeaderClass(col?: TableColumn<T>): string {
    const extra = col?.headerClass ? ` ${col.headerClass}` : '';
    if (this.compact()) {
      return `whitespace-nowrap px-3 py-2 text-left font-inter text-xs font-medium text-brandDarkBlue-400${extra}`;
    }
    const base = 'px-4 py-4 text-left font-poppins text-base font-medium text-brandDarkBlue-400';
    const splitClass = col?.splitHeader ? ' leading-tight' : '';
    return `${base}${splitClass}${extra}`;
  }

  protected getActionsTdClass(): string {
    return this.compact() ? 'px-3 py-2' : 'px-4 py-4';
  }

  /** Returns the CSS class for a column's <col> element. Defaults to 'w-1/3'. */
  protected colClass(col: TableColumn<T>): string {
    return col.colWidth ?? 'w-1/3';
  }

  /** Reads the current value from an input event's target — typed alternative to `$any($event.target)`. */
  protected readInputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  /** Reads the text value of a column. Returns '' for template/badge columns. */
  protected getCell(col: TableColumn<T>, item: T): string {
    if (col.kind === 'template' || col.kind === 'badge') return '';
    return col.cell(item);
  }

  /** Returns the badge payload for a badge column, or null for other kinds. */
  protected getBadge(col: TableColumn<T>, item: T): { label: string; classes: string } | null {
    return col.kind === 'badge' ? col.cell(item) : null;
  }

  /** Returns the TemplateRef for a template column, or null for other kinds. */
  protected getTemplateRef(col: TableColumn<T>): TemplateRef<{ $implicit: T }> | null {
    return col.kind === 'template' ? col.templateRef : null;
  }

  /** Returns the icon name for an icon-text column, or null for other kinds. */
  protected getIcon(col: TableColumn<T>): IconName | null {
    return col.kind === 'icon-text' ? col.icon : null;
  }

  /** Calls the onIconClick handler for an icon-text column if one is defined. */
  protected callIconClick(col: TableColumn<T>, item: T, event: MouseEvent): void {
    if (col.kind === 'icon-text' && col.onIconClick) {
      col.onIconClick(item, event);
    }
  }

  /** Returns the onInput handler for a score column, or null for readonly/other columns. */
  protected getScoreInput(col: TableColumn<T>): ((item: T, value: string) => void) | null {
    return col.kind === 'score' && col.onInput ? col.onInput : null;
  }

  /** Returns the validation error message for a score column cell, or null if none. */
  protected getScoreError(col: TableColumn<T>, item: T): string | null {
    return col.kind === 'score' && col.error ? col.error(item) : null;
  }

  /** Returns the full class string for an editable score input, switching to error colours when invalid. */
  protected getScoreInputClass(col: TableColumn<T>, item: T): string {
    const hasError = !!this.getScoreError(col, item);
    const border = hasError ? 'border-brandError-700' : 'border-brandDarkBlue-100';
    const text = hasError ? 'text-brandError-700' : 'text-brandDarkBlue-400';
    const focus = hasError ? 'focus:border-brandError-700' : 'focus:border-brandDarkBlue';
    return `w-26 rounded-lg border ${border} bg-brandGray-50 px-4 py-2 font-inter text-sm ${text} ${focus} focus:outline-none`;
  }
}
