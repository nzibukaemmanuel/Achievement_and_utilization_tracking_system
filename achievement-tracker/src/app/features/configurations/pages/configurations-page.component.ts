import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Blocks, LucideAngularModule, Plus, Search } from 'lucide-angular';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { DropdownFilterComponent } from '@shared/components/dropdown-filter/dropdown-filter.component';
import { CONFIGURATIONS_FILTER_OPTIONS } from '../data/configurations-filter-options';

@Component({
  selector: 'auts-configurations-page',
  imports: [LucideAngularModule, EmptyStateComponent, RouterLink, DropdownFilterComponent],
  templateUrl: './configurations-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationsPageComponent {
  protected readonly Blocks = Blocks;
  protected readonly Plus = Plus;
  protected readonly Search = Search;

  protected readonly filterOptions = CONFIGURATIONS_FILTER_OPTIONS;

  protected readonly selectedFilter = signal('');
  protected readonly showDeleteModal = signal(false);

  protected onDeleteConfirmed(): void {
    this.showDeleteModal.set(false);
  }

  protected onDeleteCancelled(): void {
    this.showDeleteModal.set(false);
  }
}
