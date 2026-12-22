import { TemplateRef } from '@angular/core';
import type { IconName } from '@shared/ui-kit/icon/icon.component';

export { TableColumnKind } from '@core/enums/table-column-kind.enum';

export type TableColumn<T> =
  | TextColumn<T>
  | TemplateColumn<T>
  | IconTextColumn<T>
  | BoxedColumn<T>
  | ScoreColumn<T>
  | BadgeColumn<T>;

export type TextColumn<T> = {
  readonly kind?: 'text';
  readonly header: string;
  readonly cell: (item: T) => string;
  readonly editable?: boolean;
  readonly splitHeader?: boolean;
  readonly colWidth?: string;
  readonly cellClass?: (item: T) => string;
  readonly headerClass?: string;
};

export type TemplateColumn<T> = {
  readonly kind: 'template';
  readonly header: string;
  readonly templateRef: TemplateRef<{ $implicit: T }>;
  /** Extra template context, so one template can serve several columns. */
  readonly context?: Readonly<Record<string, unknown>>;
  readonly splitHeader?: boolean;
  readonly colWidth?: string;
  readonly cellClass?: (item: T) => string;
  readonly headerClass?: string;
};

export type BoxedColumn<T> = {
  readonly kind: 'boxed';
  readonly header: string;
  readonly cell: (item: T) => string;
  readonly splitHeader?: boolean;
  readonly colWidth?: string;
  readonly cellClass?: (item: T) => string;
  readonly headerClass?: string;
};

export type ScoreColumn<T> = {
  readonly kind: 'score';
  readonly header: string;
  readonly cell: (item: T) => string;

  readonly onInput?: (item: T, value: string) => void;

  readonly error?: (item: T) => string | null;

  readonly placeholder?: string;
  readonly splitHeader?: boolean;
  readonly colWidth?: string;
  readonly cellClass?: (item: T) => string;
  readonly headerClass?: string;
};

export type IconTextColumn<T> = {
  readonly kind: 'icon-text';
  readonly header: string;
  readonly cell: (item: T) => string;
  readonly icon: IconName;
  readonly onIconClick?: (item: T, event: MouseEvent) => void;
  readonly showIcon?: (item: T) => boolean;
  readonly splitHeader?: boolean;
  readonly colWidth?: string;
  readonly cellClass?: (item: T) => string;
  readonly headerClass?: string;
};

export type BadgeColumn<T> = {
  readonly kind: 'badge';
  readonly header: string;
  readonly cell: (item: T) => { label: string; classes: string };
  readonly splitHeader?: boolean;
  readonly colWidth?: string;
  readonly cellClass?: (item: T) => string;
  readonly headerClass?: string;
};

export type TableRowAction<T> = {
  readonly label: string;
  readonly handler: (item: T) => void | Promise<void>;
  readonly show?: (item: T) => boolean;
  /** When true for an item, the action is still listed but grayed out and not clickable. */
  readonly disabled?: (item: T) => boolean;
  /** Tooltip explaining why the action is disabled for an item. */
  readonly disabledReason?: (item: T) => string | null;
  readonly danger?: boolean;
};

export type TableStatusConfig<T> = {
  readonly value: (item: T) => string;
  readonly activeValue: string;
  readonly activeClasses: string;
  readonly inactiveClasses: string;

  readonly classesMap?: Record<string, string>;
};

export type TableGroup<T extends { id: string }> = {
  readonly groupId: string;
  readonly primary: T;
  readonly extras: readonly T[];
};

export type GroupedDynamicRow = {
  readonly id: string;
  readonly badgeLabel: string;
  readonly badgeClasses: string;
  readonly counts: readonly number[];
  readonly piTotal: number;
};

export type GroupedDynamicGroup = {
  readonly category: string;
  readonly label: string;
  readonly rows: readonly GroupedDynamicRow[];
  readonly subtotalCounts: readonly number[];
  readonly subtotalPiTotal: number;
};

export type GroupedDynamicDetail = {
  readonly monthHeaders: readonly string[];
  readonly groups: readonly GroupedDynamicGroup[];
  readonly grandTotalCounts: readonly number[];
  readonly grandTotalPiTotal: number;
};
