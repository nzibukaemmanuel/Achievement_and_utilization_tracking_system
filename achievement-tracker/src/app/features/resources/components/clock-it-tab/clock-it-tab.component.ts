import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { ClockItService } from '@core/services/resources/clock-it.service';
import { ClockItToolbarComponent } from '@resources/components/clock-it-toolbar/clock-it-toolbar.component';
import { CLOCK_IT_LAST_SYNCED_DATE } from '@resources/data/clock-it.data';
import type { ClockItEntry } from '@resources/types/clock-it.types';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { TableComponent } from '@shared/components/table/table.component';
import { TableColumn } from '@shared/types/table.types';

@Component( {
  selector: 'auts-clock-it-tab',
  imports: [ClockItToolbarComponent, EmptyStateComponent, TableComponent],
  templateUrl: './clock-it-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
} )
export class ClockItTabComponent {
  protected readonly svc = inject( ClockItService );
  protected readonly lastSyncedDate = CLOCK_IT_LAST_SYNCED_DATE;

  private readonly nameCell =
    viewChild.required<TemplateRef<{ $implicit: ClockItEntry }>>( 'nameCell' );

  protected readonly columns = computed( (): TableColumn<ClockItEntry>[] => [
    { kind: 'template', header: 'Employee Name', templateRef: this.nameCell() },
    { kind: 'text', header: 'Project', cell: ( e ) => e.projectName },
    { kind: 'text', header: 'Clock Date', cell: ( e ) => e.period },
  ] );
}
