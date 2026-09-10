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
  public readonly rowActions = input<readonly TableRowAction<T>[]>([]);
  public readonly statusConfig = input<TableStatusConfig<T> | null>(null);
  public readonly openMenuId = input<string | null>(null);
  public readonly editingRowId = input<string | null>(null);
  public readonly editPlaceholder = input<string>('');
  public readonly clickable = input<boolean>(false);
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
        document.querySelector<HTMLElement>('[role="menu"] [role="menuitem"]')?.focus();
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

  protected onMenuToggle(id: string, event: MouseEvent): void {
    event.stopPropagation();
    const btn = event.currentTarget as HTMLElement;
    const rect = btn.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 160;
    const MENU_MIN_WIDTH = 160;
    const openLeft = window.innerWidth - rect.left < MENU_MIN_WIDTH;
    this.menuPosition.set({
      top: openUp ? null : rect.bottom + 4,
      bottom: openUp ? window.innerHeight - rect.top + 4 : null,
      left: openLeft ? null : rect.left,
      right: openLeft ? window.innerWidth - rect.right : null,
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
