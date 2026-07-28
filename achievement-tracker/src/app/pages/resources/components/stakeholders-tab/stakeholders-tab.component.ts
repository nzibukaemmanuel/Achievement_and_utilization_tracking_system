import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { StakeholderModalComponent } from '@pages/resources/components/stakeholder-modal/stakeholder-modal.component';
import type { StakeholderFormResult } from '@pages/resources/components/stakeholder-modal/stakeholder-modal.component';
import { StakeholderProjectsModalComponent } from '@pages/resources/components/stakeholder-projects-modal/stakeholder-projects-modal.component';
import { StakeholdersService } from '@core/services/resources/stakeholders.service';
import { STAKEHOLDER_COLUMNS } from '@core/data/stakeholder.data';
import { TableRowAction } from '@core/types/table.types';
import type { Stakeholder } from '@core/types/stakeholder.types';

@Component({
  selector: 'auts-stakeholders-tab',
  imports: [
    SearchBarComponent,
    EmptyStateComponent,
    ConfirmDeleteModalComponent,
    TableComponent,
    PaginationComponent,
    StakeholderModalComponent,
    StakeholderProjectsModalComponent,
  ],
  templateUrl: './stakeholders-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StakeholdersTabComponent {
  protected readonly svc = inject(StakeholdersService);
  protected readonly columns = STAKEHOLDER_COLUMNS;

  protected readonly rowActions = computed((): TableRowAction<Stakeholder>[] => [
    { label: 'Manage Projects', handler: (s) => this.svc.openManageProjects(s.id) },
    { label: 'Edit', handler: (s) => this.svc.openEditModal(s) },
    { label: 'Delete', handler: (s) => this.svc.openDeleteConfirm(s.id) },
  ]);

  protected onSaved(result: StakeholderFormResult): void {
    void this.svc.save(result.name, result.email);
  }
}
