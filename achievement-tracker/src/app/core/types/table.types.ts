import { TemplateRef } from '@angular/core';
import type { IconName } from '@shared/ui-kit/icon/icon.component';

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
  readonly splitHeader?: boolean;
  readonly colWidth?: string;
  readonly cellClass?: (item: T) => string;
  readonly headerClass?: string;
};

/** Renders the cell value inside a rounded bordered box — inline badge style (e.g. weight values). */
export type BoxedColumn<T> = {
  readonly kind: 'boxed';
  readonly header: string;
  readonly cell: (item: T) => string;
  readonly splitHeader?: boolean;
  readonly colWidth?: string;
  readonly cellClass?: (item: T) => string;
  readonly headerClass?: string;
};

/** Renders the cell value inside a full-width input-style box (e.g. project score entries). */
export type ScoreColumn<T> = {
  readonly kind: 'score';
  readonly header: string;
  readonly cell: (item: T) => string;
  /** When provided, renders an editable input and calls this handler on every keystroke. */
  readonly onInput?: (item: T, value: string) => void;
  /** When provided, returns a validation error message for the given row (null = no error). */
  readonly error?: (item: T) => string | null;
  /** Placeholder shown in the editable input, e.g. "e.g., 85". */
  readonly placeholder?: string;
  readonly splitHeader?: boolean;
  readonly colWidth?: string;
  readonly cellClass?: (item: T) => string;
  readonly headerClass?: string;
};

/** Renders a text value with a trailing icon button on the right side of the cell. */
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

/** Renders the cell as a styled badge `<span>` with classes and label both returned by `cell`. */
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
};

export type TableStatusConfig<T> = {
  readonly value: (item: T) => string;
  readonly activeValue: string;
  readonly activeClasses: string;
  readonly inactiveClasses: string;
  /** Per-value class overrides. When provided, takes precedence over activeClasses/inactiveClasses. */
  readonly classesMap?: Record<string, string>;
};

export type TableGroup<T extends { id: string }> = {
  readonly groupId: string;
  readonly primary: T;
  readonly extras: readonly T[];
};

/** A pre-resolved row for the grouped-dynamic table variant. Badge classes are resolved by the caller. */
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

/** Drives the grouped-dynamic variant of auts-table: dynamic column count, group-header rows, subtotals, grand total. */
export type GroupedDynamicDetail = {
  readonly monthHeaders: readonly string[];
  readonly groups: readonly GroupedDynamicGroup[];
  readonly grandTotalCounts: readonly number[];
  readonly grandTotalPiTotal: number;
};
