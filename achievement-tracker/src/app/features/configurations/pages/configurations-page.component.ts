import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@shared/components/icon/icon.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/breadcrumb/breadcrumb.component';
import { TableComponent } from '@shared/components/table/table.component';
import { TableRowAction } from '@shared/types/table.types';
import { GlobalMetricsFilterComponent } from '@configurations/components/global-metrics-filter/global-metrics-filter.component';
import { CONFIGURATIONS_FILTER_OPTIONS } from '@configurations/data/configurations-filter-options';
import {
  SCORING_FRAMEWORK_COLUMNS,
  SCORING_FRAMEWORK_STATUS_CONFIG,
} from '@configurations/data/scoring-framework-table.data';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { ViewFrameworkModalComponent } from '@configurations/components/view-framework-modal/view-framework-modal.component';
import { ScoringFrameworksService } from '@configurations/services/scoring-frameworks.service';
import { ScoringFramework } from '@configurations/types/scoring-framework.types';

@Component({
  selector: 'auts-configurations-page',
  imports: [
    IconComponent,
    EmptyStateComponent,
    RouterLink,
    BreadcrumbComponent,
    TableComponent,
    GlobalMetricsFilterComponent,
    ConfirmDeleteModalComponent,
    ViewFrameworkModalComponent,
  ],
  templateUrl: './configurations-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationsPageComponent {
  protected readonly breadcrumbs: BreadcrumbItem[] = [{ label: 'Scoring Framework' }];

  protected readonly searchQuery = signal('');
  protected readonly selectedStatus = signal('');
  protected readonly openMenuId = signal<string | null>(null);
  protected readonly pendingDeleteId = signal<string | null>(null);
  protected readonly viewingFramework = signal<ScoringFramework | null>(null);

  protected readonly statusOptions = CONFIGURATIONS_FILTER_OPTIONS;

  protected readonly allFrameworks = inject(ScoringFrameworksService).frameworks;

  protected readonly hasFrameworks = computed(() => this.allFrameworks().length > 0);

  protected readonly filteredFrameworks = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const status = this.selectedStatus();
    return this.allFrameworks().filter((f) => {
      const matchesSearch = !query || f.name.toLowerCase().includes(query);
      const matchesStatus = !status || f.status === status;
      return matchesSearch && matchesStatus;
    });
  });

  protected readonly columns = SCORING_FRAMEWORK_COLUMNS;

  protected readonly statusConfig = SCORING_FRAMEWORK_STATUS_CONFIG;

  protected readonly rowActions: TableRowAction<ScoringFramework>[] = [
    { label: 'View', handler: (f) => this.viewingFramework.set(f) },
    {
      label: 'Activate',
      handler: (f) => this.frameworksService.activate(f.id),
      show: (f) => f.status === 'Deactivated',
    },
    {
      label: 'Deactivate',
      handler: (f) => this.frameworksService.deactivate(f.id),
      show: (f) => f.status === 'Active',
    },
    { label: 'Delete', handler: (f) => this.pendingDeleteId.set(f.id) },
  ];

  private readonly frameworksService = inject(ScoringFrameworksService);

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown]')) {
      this.openMenuId.set(null);
    }
  }

  protected toggleMenu(id: string): void {
    this.openMenuId.set(this.openMenuId() === id ? null : id);
  }

  protected closeMenu(): void {
    this.openMenuId.set(null);
  }

  protected confirmDelete(): void {
    const id = this.pendingDeleteId();
    if (id) this.frameworksService.delete(id);
    this.pendingDeleteId.set(null);
  }
}
