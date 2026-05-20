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
import { TableColumn, TableRowAction, TableStatusConfig } from '@shared/types/table.types';
import {
  GlobalMetricsFilterComponent,
  StatusOption,
} from '@configurations/components/global-metrics-filter/global-metrics-filter.component';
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

  protected readonly statusOptions: StatusOption[] = [
    { value: '', label: 'All' },
    { value: 'Active', label: 'Active' },
    { value: 'Deactivated', label: 'Deactivated' },
  ];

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

  protected readonly columns: TableColumn<ScoringFramework>[] = [
    { header: 'Scoring Framework', cell: (f) => f.name },
    { header: 'Created At', cell: (f) => f.createdAt },
    { header: 'Created By', cell: (f) => f.createdBy },
  ];

  protected readonly statusConfig: TableStatusConfig<ScoringFramework> = {
    value: (f) => f.status,
    activeValue: 'Active',
    activeClasses: 'border-green-200 bg-green-50 text-green-800',
    inactiveClasses: 'border-brandDarkBlue-100 bg-brandGray-50 text-brandDarkBlue-800',
  };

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
