import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { StakeholderModalComponent } from '@pages/resources/components/stakeholder-modal/stakeholder-modal.component';
import type { StakeholderFormResult } from '@pages/resources/components/stakeholder-modal/stakeholder-modal.component';
import { StakeholderProjectsModalComponent } from '@pages/resources/components/stakeholder-projects-modal/stakeholder-projects-modal.component';
import { StakeholdersService } from '@core/services/resources/stakeholders.service';
import { createStakeholderColumns } from '@core/data/stakeholder.data';
import { TableRowAction } from '@core/types/table.types';
import type { Stakeholder } from '@core/types/stakeholder.types';
import { toInitials } from '@helpers/string.utils';

@Component({
  selector: 'auts-stakeholders-tab',
  imports: [
    SearchBarComponent,
    EmptyStateComponent,
    ConfirmDeleteModalComponent,
    TableComponent,
    PaginationComponent,
    SpinnerComponent,
    StakeholderModalComponent,
    StakeholderProjectsModalComponent,
  ],
  templateUrl: './stakeholders-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StakeholdersTabComponent {
  protected readonly nameCellTemplate =
    viewChild.required<TemplateRef<{ $implicit: Stakeholder }>>('nameCell');

  protected readonly svc = inject(StakeholdersService);
  protected readonly toInitials = toInitials;
  protected readonly columns = computed(() => createStakeholderColumns(this.nameCellTemplate()));

  protected readonly rowActions = computed((): TableRowAction<Stakeholder>[] => [
    { label: 'Manage Projects', handler: (s) => this.svc.openManageProjects(s.id) },
    { label: 'Delete', handler: (s) => this.svc.openDeleteConfirm(s.id), danger: true },
  ]);

  protected onSaved(result: StakeholderFormResult): void {
    void this.svc.save(result.email);
  }
}
