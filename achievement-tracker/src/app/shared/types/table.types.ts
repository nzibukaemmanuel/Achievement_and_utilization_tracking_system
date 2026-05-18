export type TableColumn<T> = {
  readonly header: string;
  readonly cell: (item: T) => string;
  readonly editable?: boolean;
};

export type TableRowAction<T> = {
  readonly label: string;
  readonly handler: (item: T) => void;
  readonly show?: (item: T) => boolean;
};

export type TableStatusConfig<T> = {
  readonly value: (item: T) => string;
  readonly activeValue: string;
  readonly activeClasses: string;
  readonly inactiveClasses: string;
};
