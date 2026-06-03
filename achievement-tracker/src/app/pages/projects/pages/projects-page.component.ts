import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DEFAULT_COLUMNS, SEED_FRAMEWORKS } from '@core/data/project.data';
import { FrameworkColumn, ScoringFramework } from '@core/types/project.types';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
@Component({
  selector: 'auts-projects-page',
  imports: [EmptyStateComponent, ButtonComponent, IconComponent],
  templateUrl: './projects-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsPageComponent {
  protected readonly isManageColumnsOpen = signal(false);
  protected readonly columnSearch = signal('');
  protected readonly draftColumns = signal<FrameworkColumn[]>(DEFAULT_COLUMNS);
  protected readonly frameworks = signal<ScoringFramework[]>(SEED_FRAMEWORKS);

  protected readonly visibleColumns = computed(() =>
    this.draftColumns().filter((column) => column.visible),
  );

  protected readonly filteredDraftColumns = computed(() => {
    const query = this.columnSearch().trim().toLowerCase();

    if (!query) {
      return this.draftColumns();
    }

    return this.draftColumns().filter((column) => column.name.toLowerCase().includes(query));
  });

  protected readonly selectedDraftCount = computed(
    () => this.draftColumns().filter((column) => column.visible).length,
  );

  protected readonly allDraftSelected = computed(
    () =>
      this.draftColumns().length > 0 && this.selectedDraftCount() === this.draftColumns().length,
  );

  protected readonly hasFrameworks = computed(() => this.frameworks().length > 0);

  protected readonly filteredFrameworks = computed(() => this.frameworks());

  protected toggleManageColumns(): void {
    this.isManageColumnsOpen.update((value) => !value);
  }

  protected onColumnSearch(event: Event): void {
    this.columnSearch.set((event.target as HTMLInputElement).value);
  }

  protected toggleSelectAll(): void {
    const shouldSelectAll = !this.allDraftSelected();

    this.draftColumns.update((columns) =>
      columns.map((column) => ({
        ...column,
        visible: shouldSelectAll,
      })),
    );
  }

  protected toggleDraftColumn(columnId: string): void {
    this.draftColumns.update((columns) =>
      columns.map((column) =>
        column.id === columnId
          ? {
              ...column,
              visible: !column.visible,
            }
          : column,
      ),
    );
  }

  protected clearDraftSelection(): void {
    this.draftColumns.update((columns) =>
      columns.map((column) => ({
        ...column,
        visible: false,
      })),
    );
  }

  protected applyColumnChanges(): void {
    this.isManageColumnsOpen.set(false);
  }

  protected weightDisplay(value?: string): string {
    return value ?? '—';
  }
}
