import { Directive, input } from '@angular/core';
import { TableColumn } from '@core/types/table.types';

/** The shape of the context passed to the table's `#groupCell` <ng-template>. */
export interface TableGroupCellContext<T extends { id: string }> {
  col: TableColumn<T>;
  item: T;
}

/**
 * Strongly types the `#groupCell` <ng-template> context inside `TableComponent`, so `let-col`
 * and `let-item` resolve to `TableColumn<T>` and `T` instead of `any` — removing the need for
 * `$any()` casts in the template. The bound value only carries the generic `T` for inference and
 * is never read at runtime.
 *
 * Usage: `<ng-template #groupCell [autsTableGroupCell]="items()" let-col="col" let-item="item">`.
 */
@Directive({
  selector: 'ng-template[autsTableGroupCell]',
})
export class TableGroupCellDirective<T extends { id: string }> {
  public readonly autsTableGroupCell = input<readonly T[]>([]);

  public static ngTemplateContextGuard<T extends { id: string }>(
    _directive: TableGroupCellDirective<T>,
    _context: unknown,
  ): _context is TableGroupCellContext<T> {
    return true;
  }
}
