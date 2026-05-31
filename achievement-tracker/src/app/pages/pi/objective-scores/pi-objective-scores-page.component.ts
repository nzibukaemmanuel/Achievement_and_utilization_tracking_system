import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { IconComponent } from '@shared/components/icon/icon.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { ToastService } from '@core/services/toast/toast.service';
import { PiService } from '@core/services/pi/pi.service';
import { ObjectiveScoreRow } from '@core/types/project.types';
import { createObjectiveScoreRow } from '@core/data/project.data';


@Component( {
  selector: 'auts-pi-objective-scores-page',
  imports: [BreadcrumbComponent, ButtonComponent, IconComponent, SpinnerComponent, ConfirmDeleteModalComponent],
  templateUrl: './pi-objective-scores-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
} )
export class PiObjectiveScoresPageComponent implements OnInit {
  private readonly route = inject( ActivatedRoute );
  private readonly router = inject( Router );
  private readonly toast = inject( ToastService );
  private readonly piService = inject( PiService );

  protected readonly piId = this.route.snapshot.paramMap.get( 'id' ) ?? '';
  protected readonly projectId = this.route.snapshot.queryParamMap.get( 'projectId' );

  protected readonly piCode = signal( '' );

  protected readonly breadcrumbItems = computed( () => [
    { label: 'Program Increments', routerLink: '/pi' },
    { label: this.piCode() || this.piId, routerLink: `/pi/${this.piId}` },
    { label: 'PI Objective Scores' },
  ] );
  protected readonly rows = signal<ObjectiveScoreRow[]>( [] );
  protected readonly loading = signal( false );
  protected readonly saving = signal( false );
  protected readonly pendingDeleteRowId = signal<string | null>( null );

  private nextRowId = 1;

  public ngOnInit() {
    void this.loadPiCode();
    this.loadObjectives();
  }

  private async loadPiCode(): Promise<void> {
    if ( !this.piId ) return;
    try {
      const pi = await this.piService.getById( this.piId );
      this.piCode.set( pi.code );
    } catch {
      // breadcrumb falls back to the raw ID
    }
  }

  private async loadObjectives(): Promise<void> {
    const { projectId, piId } = this;
    if ( !projectId || !piId ) {
      this.rows.set( [createObjectiveScoreRow( `row-${this.nextRowId++}` )] );
      return;
    }
    this.loading.set( true );
    try {
      const objectives = await this.piService.getProjectPiObjectives( projectId, piId );
      this.rows.set(
        objectives.length > 0
          ? objectives.map( ( obj ) => ( {
            id: `row-${this.nextRowId++}`,
            existingId: obj.id,
            objectiveScore: `${obj.achievementScore}%`,
            businessValue: String( obj.businessValue ),
          } ) )
          : [createObjectiveScoreRow( `row-${this.nextRowId++}` )],
      );
    } catch {
      this.toast.error( 'Failed to load objective scores.' );
      this.rows.set( [createObjectiveScoreRow( `row-${this.nextRowId++}` )] );
    } finally {
      this.loading.set( false );
    }
  }

  protected addRow(): void {
    this.rows.update( ( rows ) => [...rows, createObjectiveScoreRow( `row-${this.nextRowId++}` )] );
  }

  protected requestDeleteRow( rowId: string ): void {
    this.pendingDeleteRowId.set( rowId );
  }

  protected async confirmDeleteRow(): Promise<void> {
    const rowId = this.pendingDeleteRowId();
    if ( !rowId ) return;

    const row = this.rows().find( ( r ) => r.id === rowId );

    if ( row?.existingId ) {
      try {
        await this.piService.deletePiObjectiveScore( row.existingId );
      } catch {
        this.toast.error( 'Failed to delete objective score.' );
        this.pendingDeleteRowId.set( null );
        return;
      }
    }

    this.rows.update( ( rows ) => rows.filter( ( r ) => r.id !== rowId ) );
    this.pendingDeleteRowId.set( null );
    this.toast.success( 'Row deleted successfully.' );
  }

  protected cancelDeleteRow(): void {
    this.pendingDeleteRowId.set( null );
  }

  protected updateRow(
    rowId: string,
    field: keyof Pick<ObjectiveScoreRow, 'objectiveScore' | 'businessValue'>,
    value: string,
  ): void {
    this.rows.update( ( rows ) =>
      rows.map( ( row ) =>
        row.id === rowId
          ? { ...row, [field]: field === 'objectiveScore' ? this.normalizePercent( value ) : value }
          : row,
      ),
    );
  }

  protected onScoreInput(
    rowId: string,
    field: keyof Pick<ObjectiveScoreRow, 'objectiveScore' | 'businessValue'>,
    event: Event,
  ): void {
    const target = event.target as HTMLInputElement | null;
    this.updateRow( rowId, field, target?.value ?? '' );
  }

  protected async save(): Promise<void> {
    const { projectId, piId } = this;
    if ( !projectId ) {
      this.toast.error( 'No project selected.' );
      return;
    }

    const objectives = this.rows().map( ( row ) => {
      const businessValue = Number( row.businessValue );
      const achievementScore = Number( row.objectiveScore.replace( '%', '' ) );
      return {
        businessValue: isNaN( businessValue ) ? 0 : businessValue,
        achievementScore: isNaN( achievementScore ) ? 0 : achievementScore,
      };
    } );

    this.saving.set( true );
    try {
      await this.piService.submitProjectPiObjectiveScores( projectId, piId, objectives );
      this.toast.success( 'Objective scores saved successfully.' );
      void this.router.navigate( ['/pi', piId] );
    } catch {
      this.toast.error( 'Failed to save objective scores.' );
    } finally {
      this.saving.set( false );
    }
  }

  private normalizePercent( raw: string ): string {
    const trimmed = raw.trim();
    if ( trimmed === '' ) return '';
    const numeric = Number( trimmed.replace( '%', '' ) );
    if ( Number.isNaN( numeric ) ) return trimmed;
    return `${Math.min( 100, Math.max( 0, numeric ) )}%`;
  }
}
