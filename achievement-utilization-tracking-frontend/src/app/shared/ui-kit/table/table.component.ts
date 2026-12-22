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
import { TableColumnKind } from '@core/enums/table-column-kind.enum';
import {
  GroupedDynamicDetail,
  TableColumn,
  TableGroup,
  TableRowAction,
  TableStatusConfig,
} from '@core/types/table.types';
import { focusSibling } from '@helpers/keyboard-nav.utils';

export type { GroupedDynamicDetail, TableColumn, TableGroup, TableRowAction, TableStatusConfig };

/** A row menu item's height, used for the first placement before the menu is measured. */
const MENU_ITEM_HEIGHT = 36;
/** Narrowest a row menu is, so it opens leftward when the trigger is nearer the right edge than this. */
const MENU_MIN_WIDTH = 160;
/** Space kept clear between an open row menu and the screen edge. */
const MENU_VIEWPORT_MARGIN = 8;
/** Space between the trigger and its open row menu. */
const MENU_TRIGGER_GAP = 4;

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
  protected readonly ColumnKind = TableColumnKind;

  public readonly items = input<readonly T[]>([]);
  public readonly groups = input<readonly TableGroup<T>[] | null>(null);
  public readonly groupBadgeColumnIndex = input<number>(0);
  public readonly hideGroupExpandBadge = input<boolean>(false);
  public readonly columns = input<readonly TableColumn<T>[]>([]);
  public readonly groupedDetail = input<GroupedDynamicDetail | null>(null);
  public readonly groupedFormatValue = input<(v: number) => string>((v) => String(Math.round(v)));
  public readonly groupedTotalHeader = input<string>('PI TOTAL');
  /** Set to false to drop the trailing total column (and the subtotal/grand total cells under it). */
  public readonly groupedShowTotal = input<boolean>(true);
  public readonly rowActions = input<readonly TableRowAction<T>[]>([]);
  public readonly statusConfig = input<TableStatusConfig<T> | null>(null);
  public readonly openMenuId = input<string | null>(null);
  public readonly editingRowId = input<string | null>(null);
  public readonly editPlaceholder = input<string>('');
  public readonly clickable = input<boolean>(false);
  /** With `clickable`, limits it to the rows this returns true for. */
  public readonly rowClickable = input<(item: T) => boolean>(() => true);
  public readonly headerBorder = input<boolean>(false);
  public readonly rowHighlightId = input<string | null>(null);
  public readonly title = input<string>('');
  public readonly emptyMessage = input<string>('');
  public readonly footerCells = input<readonly string[] | null>(null);
  public readonly footerBold = input<boolean>(false);
  public readonly scrollable = input<boolean>(false);
  public readonly expandRowTemplate = input<TemplateRef<{ $implicit: T }> | null>(null);
  public readonly expandedRowId = input<string | null>(null);

  public readonly compact = input<boolean>(false);
  /**
   * A Tailwind max-height class, for example `max-h-[60vh]`. When set, the rows scroll inside the
   * table and the header row stays in view while they do.
   */
  public readonly stickyHeaderMaxHeight = input<string>('');
  /**
   * A Tailwind min-width class, for example `min-w-[56rem]`. On a screen narrower than this the
   * table scrolls sideways inside its own box instead of squeezing its columns.
   */
  public readonly minTableWidth = input<string>('');
  public readonly centerActions = input<boolean>(false);
  public readonly showChevron = input<boolean>(false);
  public readonly rowErrorConfig = input<((item: T) => string[] | null) | null>(null);
  public readonly rowSuccessConfig = input<((item: T) => boolean) | null>(null);

  public readonly selectable = input<boolean>(false);
  public readonly showSelectAll = input<boolean>(true);

  public readonly selectedIds = input<readonly string[]>([]);

  public readonly disabledIds = input<readonly string[]>([]);

  public readonly trackRowsByIndex = input<boolean>(false);

  public readonly menuToggle = output<string>();
  public readonly menuClose = output<void>();
  public readonly cellEdit = output<{ id: string; value: string }>();
  public readonly cellEditCommit = output<void>();
  public readonly rowClick = output<T>();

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
    left: number | null;
    right: number | null;
  }>({ top: 0, bottom: null, left: 0, right: null });

  /** Tallest the open row menu may be; a longer menu scrolls inside itself instead of leaving the screen. */
  protected readonly menuMaxHeight = signal<number | null>(null);

  /** The trigger the open row menu hangs from, kept to place the menu again once it is measured. */
  private _menuAnchor: DOMRect | null = null;

  /** Where the table the open row menu belongs to ends, so a menu can avoid running past it. */
  private _tableBottom: number | null = null;

  private readonly _destroyRef = inject(DestroyRef);

  constructor() {
    effect(() => {
      this.groups();
      this.expandedGroupId.set(null);
    });

    const onScroll = (): void => {
      if (this.openMenuId() !== null) this.menuClose.emit();
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    this._destroyRef.onDestroy(() => document.removeEventListener('scroll', onScroll, true));

    const onResize = (): void => {
      if (this.openMenuId() === null) return;
      this._menuAnchor = null;
      this.menuClose.emit();
    };
    window.addEventListener('resize', onResize, { passive: true });
    this._destroyRef.onDestroy(() => window.removeEventListener('resize', onResize));

    const onDocumentClick = (event: Event): void => {
      if (this.openMenuId() === null) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('[data-dropdown]')) return;
      this.menuClose.emit();
    };
    document.addEventListener('click', onDocumentClick);
    this._destroyRef.onDestroy(() => document.removeEventListener('click', onDocumentClick));

    effect(() => {
      if (this.openMenuId() === null) return;
      queueMicrotask(() => {
        this.fitOpenMenu();
        const items = document.querySelectorAll<HTMLElement>('[role="menu"] [role="menuitem"]');
        const firstEnabled = Array.from(items).find(
          (el) => el.getAttribute('aria-disabled') !== 'true',
        );
        (firstEnabled ?? items[0])?.focus();
      });
    });
  }

  protected onMenuKeydown(event: KeyboardEvent): void {
    const container = event.currentTarget as HTMLElement;
    const current = document.activeElement as HTMLElement;
    const itemSelector = '[role="menuitem"]';

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        focusSibling(container, current, itemSelector, 1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        focusSibling(container, current, itemSelector, -1);
        break;
      case 'Home':
        event.preventDefault();
        container.querySelector<HTMLElement>(itemSelector)?.focus();
        break;
      case 'End': {
        event.preventDefault();
        const items = container.querySelectorAll<HTMLElement>(itemSelector);
        items[items.length - 1]?.focus();
        break;
      }
      case 'Escape':
        event.preventDefault();
        this.menuClose.emit();
        break;
    }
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

  protected trackById(index: number, item: T): string {
    return this.trackRowsByIndex() ? String(index) : item.id;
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

  protected isActionDisabled(action: TableRowAction<T>, item: T): boolean {
    return action.disabled?.(item) ?? false;
  }

  protected actionTitle(action: TableRowAction<T>, item: T): string | null {
    return this.isActionDisabled(action, item) ? (action.disabledReason?.(item) ?? null) : null;
  }

  protected async onActionClick(action: TableRowAction<T>, item: T): Promise<void> {
    if (this.isActionDisabled(action, item)) return;
    const pending = action.handler(item);
    this.menuClose.emit();
    await pending;
  }

  protected onMenuToggle(id: string, event: MouseEvent): void {
    event.stopPropagation();
    const btn = event.currentTarget as HTMLElement;
    const rect = btn.getBoundingClientRect();
    this._menuAnchor = rect;
    const tableRect = btn.closest('table')?.getBoundingClientRect();
    this._tableBottom = tableRect && tableRect.height > 0 ? tableRect.bottom : null;
    const item = this.items().find((candidate) => candidate.id === id);
    const estimatedHeight = (item ? this.visibleActions(item).length : 0) * MENU_ITEM_HEIGHT;
    this.placeMenu(rect, estimatedHeight);
    this.menuToggle.emit(id);
  }

  /**
   * Puts the open menu beneath its trigger, or above it when the menu does not fit below and there
   * is more room above. It also goes above when it would run past the bottom of the table (over
   * the pagination, say) and fits above the trigger. When it fits on neither side it takes the
   * roomier side and scrolls inside itself, so no option is ever cut off by the screen edge.
   */
  private placeMenu(anchor: DOMRect, menuHeight: number): void {
    const spaceBelow = window.innerHeight - anchor.bottom - MENU_VIEWPORT_MARGIN;
    const spaceAbove = anchor.top - MENU_VIEWPORT_MARGIN;
    const spaceBelowTable =
      this._tableBottom === null ? Infinity : this._tableBottom - anchor.bottom;
    const noRoomBelow = menuHeight > spaceBelow && spaceAbove > spaceBelow;
    const passesTableEnd = menuHeight > spaceBelowTable && menuHeight <= spaceAbove;
    const openUp = noRoomBelow || passesTableEnd;
    const openLeft = window.innerWidth - anchor.left < MENU_MIN_WIDTH;
    this.menuMaxHeight.set(Math.max(0, openUp ? spaceAbove : spaceBelow));
    this.menuPosition.set({
      top: openUp ? null : anchor.bottom + MENU_TRIGGER_GAP,
      bottom: openUp ? window.innerHeight - anchor.top + MENU_TRIGGER_GAP : null,
      left: openLeft ? null : anchor.left,
      right: openLeft ? window.innerWidth - anchor.right : null,
    });
  }

  /** Places the open menu again using its real height, now that it is on the page. */
  private fitOpenMenu(): void {
    const menu = document.querySelector<HTMLElement>('[role="menu"][data-dropdown]');
    if (!menu || !this._menuAnchor) return;
    this.placeMenu(this._menuAnchor, menu.scrollHeight);
  }

  protected isRowInteractive(item: T): boolean {
    return (this.clickable() && this.rowClickable()(item)) || !!this.expandRowTemplate();
  }

  protected onRowClick(item: T): void {
    if (this.isRowInteractive(item)) this.rowClick.emit(item);
  }

  protected readonly headerSticky = computed(
    () => this.compact() || this.stickyHeaderMaxHeight() !== '',
  );

  protected readonly tableClass = computed(() =>
    `w-full table-fixed border-collapse ${this.minTableWidth()}`.trim(),
  );

  /** The box the table scrolls in: sideways always, and up and down when it has a max height. */
  protected readonly scrollerClass = computed(() => {
    const maxHeight = this.stickyHeaderMaxHeight();
    return maxHeight ? `overflow-auto ${maxHeight}` : 'overflow-x-auto';
  });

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
      if (this.isRowInteractive(item)) {
        parts.push(
          'cursor-pointer transition-colors hover:bg-brandGray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brandDarkBlue',
        );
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

  protected colClass(col: TableColumn<T>): string {
    return col.colWidth ?? 'w-1/3';
  }

  protected readInputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected getCell(col: TableColumn<T>, item: T): string {
    if (col.kind === TableColumnKind.Template || col.kind === TableColumnKind.Badge) return '';
    return col.cell(item);
  }

  protected getBadge(col: TableColumn<T>, item: T): { label: string; classes: string } | null {
    return col.kind === TableColumnKind.Badge ? col.cell(item) : null;
  }

  protected getTemplateRef(col: TableColumn<T>): TemplateRef<{ $implicit: T }> | null {
    return col.kind === TableColumnKind.Template ? col.templateRef : null;
  }

  protected getTemplateContext(col: TableColumn<T>, item: T): { $implicit: T } {
    return col.kind === TableColumnKind.Template
      ? { ...col.context, $implicit: item }
      : { $implicit: item };
  }

  protected getIcon(col: TableColumn<T>): IconName | null {
    return col.kind === TableColumnKind.IconText ? col.icon : null;
  }

  protected callIconClick(col: TableColumn<T>, item: T, event: MouseEvent): void {
    if (col.kind === TableColumnKind.IconText && col.onIconClick) {
      col.onIconClick(item, event);
    }
  }

  protected getScoreInput(col: TableColumn<T>): ((item: T, value: string) => void) | null {
    return col.kind === TableColumnKind.Score && col.onInput ? col.onInput : null;
  }

  protected getScoreError(col: TableColumn<T>, item: T): string | null {
    return col.kind === TableColumnKind.Score && col.error ? col.error(item) : null;
  }

  protected getScoreInputClass(col: TableColumn<T>, item: T): string {
    const hasError = !!this.getScoreError(col, item);
    const border = hasError ? 'border-brandError-700' : 'border-brandDarkBlue-100';
    const text = hasError ? 'text-brandError-700' : 'text-brandDarkBlue-400';
    const focus = hasError ? 'focus:border-brandError-700' : 'focus:border-brandDarkBlue';
    return `w-26 rounded-lg border ${border} bg-brandGray-50 px-4 py-2 font-inter text-sm ${text} ${focus} focus:outline-none`;
  }
}
