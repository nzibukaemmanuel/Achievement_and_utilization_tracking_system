import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { ArmServicesService } from '@core/services/resources/arm-services.service';
import { ARM_SERVICE_COLUMNS } from '@core/data/arm-service.data';
import type { ArmService } from '@core/types/arm-service.types';
import type { TableRowAction } from '@core/types/table.types';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';

@Component({
  selector: 'auts-arm-services-tab',
  imports: [
    EmptyStateComponent,
    SearchBarComponent,
    DropdownFilterComponent,
    PaginationComponent,
    TableComponent,
  ],
  templateUrl: './arm-services-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArmServicesTabComponent implements OnInit {
  protected readonly svc = inject(ArmServicesService);
  protected readonly columns = ARM_SERVICE_COLUMNS;
  protected readonly openMenuId = signal<string | null>(null);

  protected readonly rowActions: readonly TableRowAction<ArmService>[] = [
    {
      label: 'Open in Grafana',
      handler: (s) => {
        window.open(s.dashboardUrl!, '_blank', 'noopener');
      },
      show: (s) => !!s.dashboardUrl,
    },
  ];

  public ngOnInit(): void {
    void this.svc.load();
  }

  protected onMenuToggle(id: string): void {
    this.openMenuId.set(this.openMenuId() === id ? null : id);
  }

  protected onMenuClose(): void {
    this.openMenuId.set(null);
  }
}
