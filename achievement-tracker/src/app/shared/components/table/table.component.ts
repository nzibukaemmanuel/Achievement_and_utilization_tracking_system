import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '@shared/components/icon/icon.component';
import { TableColumn, TableRowAction, TableStatusConfig } from '@shared/types/table.types';

export type { TableColumn, TableRowAction, TableStatusConfig };

@Component({
  selector: 'auts-table',
  imports: [IconComponent, FormsModule],
  templateUrl: './table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableComponent<T extends { id: string }> {
  public readonly items = input.required<readonly T[]>();
  public readonly columns = input.required<readonly TableColumn<T>[]>();
  public readonly rowActions = input<readonly TableRowAction<T>[]>([]);
  public readonly statusConfig = input<TableStatusConfig<T> | null>(null);
  public readonly openMenuId = input<string | null>(null);
  public readonly editingRowId = input<string | null>(null);
  public readonly editPlaceholder = input<string>('');

  public readonly menuToggle = output<string>();
  public readonly menuClose = output<void>();
  public readonly cellEdit = output<{ id: string; value: string }>();
  public readonly cellEditCommit = output<void>();

  protected readonly menuPosition = signal<{ top: number; left: number }>({ top: 0, left: 0 });

  protected trackById(_index: number, item: T): string {
    return item.id;
  }

  protected getStatusClasses(item: T): string {
    const config = this.statusConfig();
    if (!config) return '';
    return config.value(item) === config.activeValue
      ? config.activeClasses
      : config.inactiveClasses;
  }

  protected visibleActions(item: T): readonly TableRowAction<T>[] {
    return this.rowActions().filter((a) => !a.show || a.show(item));
  }

  protected onMenuToggle(id: string, event: MouseEvent): void {
    const btn = event.currentTarget as HTMLElement;
    const rect = btn.getBoundingClientRect();
    this.menuPosition.set({ top: rect.bottom + 4, left: rect.left });
    this.menuToggle.emit(id);
  }
}
