import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  TemplateRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { TableColumn, TableComponent } from '@shared/ui-kit/table/table.component';
import { EmployeeBonusDetailModalComponent } from '../components/employee-bonus-detail-modal.component';
import { BonusScoresStore } from '@store/bonus-scores.store';
import type { BonusMonthlyGroup, BonusScoreRow } from '@core/types/bonus-scores.types';
import { PAGE_SIZE } from '@helpers/pagination.utils';
import { FINANCE_ONLY, hasRole } from '@helpers/permissions';
import { UserService } from '@core/services/user/user.service';

@Component( {
  selector: 'auts-bonus-scores-page',
  imports: [
    BreadcrumbComponent,
    ButtonComponent,
    SearchBarComponent,
    DropdownFilterComponent,
    EmptyStateComponent,
    SpinnerComponent,
    TableComponent,
    PaginationComponent,
    IconComponent,
    EmployeeBonusDetailModalComponent,
  ],
  providers: [BonusScoresStore],
  templateUrl: './bonus-scores-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
} )
export class BonusScoresPageComponent implements OnInit {
  protected readonly store = inject( BonusScoresStore );
  protected readonly pageSize = PAGE_SIZE;

  private readonly route = inject( ActivatedRoute );
  private readonly userService = inject( UserService );
  private readonly employeeNameTpl = viewChild.required<TemplateRef<{ $implicit: BonusScoreRow }>>( 'employeeNameTpl' );
  private readonly chevronTpl = viewChild.required<TemplateRef<{ $implicit: BonusScoreRow }>>( 'chevronTpl' );

  protected readonly isFinance = computed( () => hasRole( this.userService.role(), FINANCE_ONLY ) );

  protected readonly columns = computed( (): TableColumn<BonusScoreRow>[] => {
    const nameTpl = this.employeeNameTpl();
    const chevron = this.chevronTpl();
    if ( this.isFinance() ) {
      return [
        { kind: 'template', header: 'Employee Name', templateRef: nameTpl, colWidth: 'w-64' },
        { header: 'Position', cell: ( row ) => row.seniorityLevel, colWidth: 'w-44' },
        { header: 'Bonus Score', cell: ( row ) => `${row.score.toFixed( 2 )}%`, colWidth: 'w-36' },
        { kind: 'template', header: '', templateRef: chevron, colWidth: 'w-12' },
      ];
    }
    return [
      { kind: 'template', header: 'Employee Name', templateRef: nameTpl, colWidth: 'w-64' },
      { header: 'Project', cell: ( row ) => row.projectName, colWidth: 'w-48' },
      { header: 'Position', cell: ( row ) => row.seniorityLevel, colWidth: 'w-44' },
      { header: 'Bonus Score', cell: ( row ) => `${row.score.toFixed( 2 )}%`, colWidth: 'w-36' },
      { kind: 'template', header: '', templateRef: chevron, colWidth: 'w-12' },
    ];
  } );

  protected readonly selectedGroup = signal<BonusMonthlyGroup | null>( null );

  public ngOnInit(): void {
    const piPeriodId = this.route.snapshot.queryParamMap.get( 'piPeriodId' );
    void this.store.init( piPeriodId );
  }

  protected openModal( row: BonusScoreRow ): void {
    const group = this.store.monthlyGroupMap().get( row.employee.id ) ?? null;
    this.selectedGroup.set( group );
  }

  protected closeModal(): void {
    this.selectedGroup.set( null );
  }

  protected getInitials( fullName: string ): string {
    return fullName
      .split( ' ' )
      .map( ( n ) => n[0] ?? '' )
      .slice( 0, 2 )
      .join( '' )
      .toUpperCase();
  }
}
