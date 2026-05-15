import { ChangeDetectionStrategy, Component, computed, model, output, signal } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { ColumnDef } from '@configurations/types/scoring-framework.types';

@Component({
  selector: 'auts-manage-columns',
  imports: [IconComponent],
  templateUrl: './manage-columns.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManageColumnsComponent {
  public readonly columns = model.required<ColumnDef[]>();
  public readonly columnsChange = output<ColumnDef[]>();

  protected readonly isOpen = signal(false);
  protected readonly columnSearch = signal('');
  protected readonly draftColumns = signal<ColumnDef[]>([]);

  protected readonly filteredDraftColumns = computed(() => {
    const search = this.columnSearch().toLowerCase();
    return this.draftColumns().filter((col) => col.name.toLowerCase().includes(search));
  });

  protected readonly allDraftSelected = computed(() =>
    this.draftColumns().every((col) => col.visible),
  );

  protected readonly selectedDraftCount = computed(
    () => this.draftColumns().filter((col) => col.visible).length,
  );

  protected toggle(): void {
    if (!this.isOpen()) {
      this.draftColumns.set(this.columns().map((col) => ({ ...col })));
      this.columnSearch.set('');
    }
    this.isOpen.update((open) => !open);
  }

  protected toggleSelectAll(): void {
    const next = !this.allDraftSelected();
    this.draftColumns.update((cols) => cols.map((col) => ({ ...col, visible: next })));
  }

  protected toggleDraftColumn(id: string): void {
    this.draftColumns.update((cols) =>
      cols.map((col) => (col.id === id ? { ...col, visible: !col.visible } : col)),
    );
  }

  protected clearDraftSelection(): void {
    this.draftColumns.update((cols) => cols.map((col) => ({ ...col, visible: false })));
  }

  protected applyColumnChanges(): void {
    const applied = this.draftColumns().map((col) => ({ ...col }));
    this.columns.set(applied);
    this.columnsChange.emit(applied);
    this.isOpen.set(false);
  }
}
