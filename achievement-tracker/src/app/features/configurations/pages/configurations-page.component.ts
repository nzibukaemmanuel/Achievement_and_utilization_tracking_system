import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@shared/components/icon/icon.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { DropdownFilterComponent } from '@shared/components/dropdown-filter/dropdown-filter.component';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/breadcrumb/breadcrumb.component';
import { CONFIGURATIONS_FILTER_OPTIONS } from '@configurations/data/configurations-filter-options';
import { ScoringFrameworksService } from '@configurations/services/scoring-frameworks.service';
import { FrameworksTableComponent } from '@configurations/components/frameworks-table/frameworks-table.component';

@Component({
  selector: 'auts-configurations-page',
  imports: [
    IconComponent,
    EmptyStateComponent,
    RouterLink,
    DropdownFilterComponent,
    FrameworksTableComponent,
    BreadcrumbComponent,
  ],
  templateUrl: './configurations-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationsPageComponent {
  protected readonly breadcrumbs: BreadcrumbItem[] = [{ label: 'Scoring Framework' }];

  protected readonly filterOptions = CONFIGURATIONS_FILTER_OPTIONS;
  protected readonly selectedFilter = signal('');
  protected readonly searchQuery = signal('');
  protected readonly showDeleteModal = signal(false);

  protected readonly allFrameworks = inject(ScoringFrameworksService).frameworks;

  protected readonly hasFrameworks = computed(() => this.allFrameworks().length > 0);

  protected readonly filteredFrameworks = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    let list = this.allFrameworks();

    if (query) {
      list = list.filter((f) => f.name.toLowerCase().includes(query));
    }

    if (this.selectedFilter() === 'newest') {
      list = [...list].reverse();
    } else if (this.selectedFilter() === 'oldest') {
      list = [...list];
    }

    return list;
  });

  protected onDeleteConfirmed(): void {
    this.showDeleteModal.set(false);
  }

  protected onDeleteCancelled(): void {
    this.showDeleteModal.set(false);
  }
}
