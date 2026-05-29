import { TemplateRef } from '@angular/core';

export type TableColumn<T> = TextColumn<T> | TemplateColumn<T>;

export type TextColumn<T> = {
  readonly kind?: 'text';
  readonly header: string;
  readonly cell: (item: T) => string;
  readonly editable?: boolean;
  readonly colWidth?: string;
};

export type TemplateColumn<T> = {
  readonly kind: 'template';
  readonly header: string;
  readonly templateRef: TemplateRef<{ $implicit: T }>;
  readonly colWidth?: string;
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
