import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  OnInit,
  computed,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { UserService } from '@core/services/user/user.service';
import { ADMIN_AND_DELIVERY_COACH, DELIVERY_COACH_ONLY, hasRole } from '@core/utils/permissions';
import { HasRoleDirective } from '@shared/directives/has-role.directive';
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { DropdownMenuComponent } from '@shared/components/dropdown-menu/dropdown-menu.component';
import { CardComponent } from '@shared/components/card/card.component';
import { IconComponent } from '@shared/components/icon/icon.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { UploadProjectScoresModalComponent } from '@pages/pi/upload-project-scores-modal/upload-project-scores-modal.component';
import { TableComponent } from '@shared/components/table/table.component';
import { PiDetailStore } from '@store/pi-detail.store';
import { ProjectsService } from '@core/services/resources/projects.service';
import type { PiDetailTab } from '@core/types/store.types';
import type { PiProject } from '@core/types/project.types';
import type { TableColumn, TableRowAction } from '@shared/types/table.types';
import { TABS } from '@core/data/pi.data';
import { Metric } from '@core/types/pi.types';

@Component( {
  selector: 'auts-pi-detail',
  imports: [
    CommonModule,
    BreadcrumbComponent,
    ButtonComponent,
    CardComponent,
    IconComponent,
    TableComponent,
    DropdownMenuComponent,
    UploadProjectScoresModalComponent,
    AddModalComponent,
    ConfirmDeleteModalComponent,
    HasRoleDirective,
  ],
  providers: [PiDetailStore, ProjectsService],
  templateUrl: './pi-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
} )
export class PiDetailComponent implements OnInit {
  private readonly route = inject( ActivatedRoute );
  private readonly userService = inject( UserService );
  protected readonly store = inject( PiDetailStore );
  protected readonly tabs = TABS;
  protected readonly bonusOptions = ['Client', 'Internal Approved', 'Internal Unapproved'] as const;
  protected readonly deliveryCoachOnly = DELIVERY_COACH_ONLY;
  protected readonly adminAndDc = ADMIN_AND_DELIVERY_COACH;

  private readonly isDeliveryCoach = computed( () =>
    hasRole( this.userService.role(), DELIVERY_COACH_ONLY ),
  );
  private readonly canManagePi = computed( () =>
    hasRole( this.userService.role(), ADMIN_AND_DELIVERY_COACH ),
  );

  protected readonly frameworkColumns: readonly TableColumn<Metric>[] = [
    { header: 'Performance Metrics', cell: ( m ) => m.name },
    { kind: 'boxed', header: 'Weight', cell: ( m ) => String( m.weight ) },
  ];

  protected readonly projectColumns: readonly TableColumn<PiProject>[] = [
    { header: 'Project Name', cell: ( p ) => p.name },
    { header: 'Project Type', cell: ( p ) => p.type },
    {
      kind: 'icon-text',
      header: 'Bonus Eligible',
      cell: ( p ) => p.bonusEligible,
      icon: 'chevron-down',
      onIconClick: ( p, event ) => {
        event.stopPropagation();
        const btn = event.currentTarget as HTMLElement;
        const rect = btn.getBoundingClientRect();
        this.store.openBonusDropdown( p.id, { top: rect.bottom + 4, left: rect.left } );
      },
    },
  ];

  protected readonly projectRowActions = computed( (): readonly TableRowAction<PiProject>[] => [
    {
      label: 'Add Project Scores',
      handler: ( p ) => this.store.openAddScoresModal( p.id ),
      show: () => this.isDeliveryCoach(),
    },
    {
      label: 'Add PI Objectives scores',
      handler: ( p ) => this.store.navigateToObjectiveScores( p.id ),
      show: () => this.isDeliveryCoach(),
    },
    {
      label: 'Compute Score',
      handler: ( p ) => void this.store.finalizeProject( p.id ),
      show: () => this.isDeliveryCoach(),
    },
    {
      label: 'Remove Project',
      handler: ( p ) => this.store.openDeleteConfirm( p.id ),
      show: () => this.canManagePi(),
    },
  ] );

  @HostListener( 'document:click', ['$event'] )
  protected closeDropdowns( event: Event ): void {
    if ( ( event.target as HTMLElement | null )?.closest?.( '[data-manage-columns]' ) ) return;
    this.store.closeAllDropdowns();
  }

  public ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get( 'id' ) ?? '';
    void this.store.load( id );
  }

  protected tabClass( tab: PiDetailTab ): string {
    const base =
      'flex flex-1 flex-col items-center justify-center px-4 py-3 font-inter text-sm font-medium text-brandDarkBlue transition-colors';
    return this.store.activeTab() === tab
      ? `${base} -mb-px border-b-2 border-brandDarkBlue-800`
      : base;
  }

  protected toggleAddProjectDropdown( event: Event ): void {
    event.stopPropagation();
    this.store.toggleAddProjectDropdown();
  }
}
