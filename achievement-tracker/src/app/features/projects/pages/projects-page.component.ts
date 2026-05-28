import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { IconComponent } from '@shared/components/icon/icon.component';

type FrameworkColumn = {
  id: string;
  name: string;
  visible: boolean;
};

type ScoringFramework = {
  id: string;
  name: string;
  weights: Record<string, string>;
};

const DEFAULT_COLUMNS: FrameworkColumn[] = [
  { id: 'delivery', name: 'Delivery', visible: true },
  { id: 'quality', name: 'Quality', visible: true },
  { id: 'governance', name: 'Governance', visible: true },
  { id: 'risk', name: 'Risk', visible: false },
  { id: 'customer', name: 'Customer Impact', visible: false },
];

const DEFAULT_FRAMEWORKS: ScoringFramework[] = [
  {
    id: '1',
    name: 'Platform Delivery',
    weights: {
      delivery: '35%',
      quality: '25%',
      governance: '20%',
      risk: '10%',
      customer: '10%',
    },
  },
  {
    id: '2',
    name: 'Customer Growth',
    weights: {
      delivery: '20%',
      quality: '15%',
      governance: '15%',
      risk: '20%',
      customer: '30%',
    },
  },
  {
    id: '3',
    name: 'Operational Excellence',
    weights: {
      delivery: '25%',
      quality: '30%',
      governance: '25%',
      risk: '10%',
      customer: '10%',
    },
  },
];

@Component({
  selector: 'auts-projects-page',
  imports: [EmptyStateComponent, IconComponent],
  templateUrl: './projects-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsPageComponent {
  protected readonly isManageColumnsOpen = signal(false);
  protected readonly columnSearch = signal('');
  protected readonly draftColumns = signal<FrameworkColumn[]>([...DEFAULT_COLUMNS]);
  protected readonly frameworks = signal<ScoringFramework[]>(DEFAULT_FRAMEWORKS);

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
