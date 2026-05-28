import { ChangeDetectionStrategy, Component, computed, model, output } from '@angular/core';
import { CheckboxDropdownComponent } from '@shared/components/checkbox-dropdown/checkbox-dropdown.component';
import { ColumnDef } from '@configurations/types/scoring-framework.types';

@Component({
  selector: 'auts-manage-columns',
  imports: [CheckboxDropdownComponent],
  templateUrl: './manage-columns.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManageColumnsComponent {
  public readonly columns = model.required<ColumnDef[]>();
  public readonly columnsChange = output<ColumnDef[]>();

  protected readonly columnItems = computed(() =>
    this.columns().map((col) => ({ id: col.id, name: col.name })),
  );

  protected readonly visibleColumnIds = computed(
    () =>
      new Set(
        this.columns()
          .filter((col) => col.visible)
          .map((col) => col.id),
      ),
  );

  protected onColumnsApplied(ids: Set<string>): void {
    const applied = this.columns().map((col) => ({ ...col, visible: ids.has(col.id) }));
    this.columns.set(applied);
    this.columnsChange.emit(applied);
  }
}
