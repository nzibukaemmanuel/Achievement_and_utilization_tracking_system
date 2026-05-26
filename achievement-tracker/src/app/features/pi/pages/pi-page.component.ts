import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ButtonComponent } from '@shared/components/button/button.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { DropdownFilterComponent } from '@shared/components/dropdown-filter/dropdown-filter.component';
import { TableComponent } from '@shared/components/table/table.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { TableColumn, TableRowAction, TableStatusConfig } from '@shared/types/table.types';
import { FilterOption } from '@shared/types/filter-option';
import { usePagination, PAGE_SIZE } from '@shared/utils/pagination.utils';
import { ToastService } from '@core/services/toast.service';
import { ScoringFrameworksService } from '@configurations/services/scoring-frameworks.service';
import { CreatePiModalComponent } from '@pi/components/create-pi-modal/create-pi-modal.component';
import { PiService } from '@pi/services/pi.service';
import { Pi, CreatePiInput } from '@pi/types/pi.types';

const PI_STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Active',
  UPCOMING: 'Upcoming',
  COMPLETED: 'Completed',
  FINALIZED: 'Finalized',
};

const STATUS_OPTIONS: FilterOption[] = [
  { value: '', label: 'All' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'UPCOMING', label: 'Deactivated' },
];

@Component( {
  selector: 'auts-pi-page',
  imports: [
    ButtonComponent,
    EmptyStateComponent,
    SearchBarComponent,
    DropdownFilterComponent,
    TableComponent,
    PaginationComponent,
    CreatePiModalComponent,
  ],
  templateUrl: './pi-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
} )
export class PiPageComponent {
  protected readonly statusOptions = STATUS_OPTIONS;
  protected readonly pageSize = PAGE_SIZE;

  protected readonly searchQuery = signal( '' );
  protected readonly statusFilter = signal( '' );
  protected readonly showCreateModal = signal( false );
  protected readonly openMenuId = signal<string | null>( null );

  protected readonly frameworkOptions = computed( () =>
    this.frameworksService.frameworks().map( ( f ) => ( { value: f.id, label: f.name } ) ),
  );

  protected readonly filteredPis = computed( () => {
    const query = this.searchQuery().toLowerCase();
    const status = this.statusFilter();
    return this.piService
      .piPeriods()
      .filter(
        ( pi ) =>
          ( !query || pi.code.toLowerCase().includes( query ) ) && ( !status || pi.status === status ),
      );
  } );

  protected readonly pagination = usePagination( this.filteredPis );

  protected readonly columns: readonly TableColumn<Pi>[] = [
    { header: 'Name', cell: ( pi ) => pi.code },
    { header: 'Start Date', cell: ( pi ) => pi.startDate },
  ];

  protected readonly rowActions: readonly TableRowAction<Pi>[] = [
    {
      label: 'Activate',
      handler: ( pi ) => this.onActivate( pi ),
      show: ( pi ) => pi.status === 'UPCOMING',
    },
    {
      label: 'Deactivate',
      handler: ( pi ) => this.onDeactivate( pi ),
      show: ( pi ) => pi.status === 'ACTIVE',
    },
    { label: 'Delete', handler: ( pi ) => this.onDelete( pi ) },
  ];

  protected readonly statusConfig: TableStatusConfig<Pi> = {
    value: ( pi ) => PI_STATUS_LABELS[ pi.status ] ?? pi.status,
    activeValue: 'Active',
    activeClasses: 'border-green-200 bg-green-50 text-green-800',
    inactiveClasses: 'border-gray-300 bg-gray-100 text-gray-800',
  };

  private readonly piService = inject( PiService );
  private readonly frameworksService = inject( ScoringFrameworksService );
  private readonly toast = inject( ToastService );

  protected onSearchChange( query: string ): void {
    this.searchQuery.set( query );
    this.pagination.reset();
  }

  protected onStatusFilterChange( value: string ): void {
    this.statusFilter.set( value );
    this.pagination.reset();
  }

  protected openCreateModal(): void {
    this.showCreateModal.set( true );
  }

  protected closeCreateModal(): void {
    this.showCreateModal.set( false );
  }

  protected async onCreateConfirmed( input: CreatePiInput ): Promise<void> {
    this.showCreateModal.set( false );
    try {
      await this.piService.create( input );
      this.toast.success( 'PI created successfully' );
    } catch {
      this.toast.error( 'PI creation failed' );
    }
  }

  protected onMenuToggle( id: string ): void {
    this.openMenuId.update( ( current ) => ( current === id ? null : id ) );
  }

  protected onMenuClose(): void {
    this.openMenuId.set( null );
  }

  private async onActivate( pi: Pi ): Promise<void> {
    try {
      await this.piService.activate( pi.id );
      this.toast.success( `${pi.code} activated successfully.` );
    } catch {
      this.toast.error( `Failed to activate ${pi.code}.` );
    }
  }

  private async onDeactivate( pi: Pi ): Promise<void> {
    try {
      await this.piService.deactivate( pi.id );
      this.toast.success( `${pi.code} deactivated successfully.` );
    } catch {
      this.toast.error( `Failed to deactivate ${pi.code}.` );
    }
  }

  private async onDelete( pi: Pi ): Promise<void> {
    try {
      await this.piService.delete( pi.id );
      this.toast.success( `${pi.code} deleted successfully.` );
    } catch {
      this.toast.error( `Failed to delete ${pi.code}.` );
    }
  }
}
