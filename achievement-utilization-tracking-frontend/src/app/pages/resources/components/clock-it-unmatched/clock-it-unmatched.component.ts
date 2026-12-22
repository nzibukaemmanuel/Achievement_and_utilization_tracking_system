import { ChangeDetectionStrategy, Component, inject, type OnInit } from '@angular/core';
import { ClockItUnmatchedService } from '@core/services/resources/clock-it-unmatched.service';
import type { ClockItUnmatchedRow } from '@core/types/clock-it.types';
import type { TableColumn } from '@core/types/table.types';
import { unmatchedMonthOptions, unmatchedYearOptions } from '@helpers/clock-it-unmatched.utils';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';

/** The Clock-IT entries the sync could not match to an AUTS employee or project. */
@Component({
  selector: 'auts-clock-it-unmatched',
  imports: [
    ButtonComponent,
    DropdownFilterComponent,
    EmptyStateComponent,
    PaginationComponent,
    SpinnerComponent,
    TableComponent,
  ],
  providers: [ClockItUnmatchedService],
  templateUrl: './clock-it-unmatched.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClockItUnmatchedComponent implements OnInit {
  protected readonly svc = inject(ClockItUnmatchedService);

  protected readonly yearOptions = unmatchedYearOptions();
  protected readonly monthOptions = unmatchedMonthOptions();

  protected readonly columns: TableColumn<ClockItUnmatchedRow>[] = [
    { header: 'Clock-IT Employee ID', cell: (row) => row.clockitEmployeeId },
    { header: 'Clock-IT Project ID', cell: (row) => row.clockitProjectId },
    { header: 'AUTS Project', cell: (row) => row.projectName },
    { header: 'Period', cell: (row) => row.period },
    { header: 'Reason', cell: (row) => row.reasonLabel },
    { header: 'Created', cell: (row) => row.createdAt },
  ];

  public ngOnInit(): void {
    void this.svc.load();
  }
}
