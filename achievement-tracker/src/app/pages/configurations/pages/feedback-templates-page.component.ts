import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  OnInit,
  computed,
  inject,
} from '@angular/core';
import { Router } from '@angular/router';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { ModalComponent } from '@shared/ui-kit/modal/modal.component';
import { TemplatePreviewModalComponent } from '@pages/configurations/components/template-preview-modal/template-preview-modal.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { TableRowAction } from '@core/types/table.types';
import {
  FEEDBACK_TEMPLATE_AVAILABILITY_OPTIONS,
  FEEDBACK_TEMPLATE_COLUMNS,
  FEEDBACK_TEMPLATE_STATUS_CONFIG,
  FEEDBACK_TEMPLATE_STATUS_OPTIONS,
  PUBLISH_TEMPLATE_CONFIRM_MESSAGE,
} from '@core/data/feedback-templates.data';
import { FormTemplate, TemplateStatus } from '@core/types/form-template.types';
import { FormTemplatesStore } from '@store/form-templates.store';
import { FormTemplateService } from '@core/services/form-templates/form-template.service';

@Component({
  selector: 'auts-feedback-templates-page',
  imports: [
    SearchBarComponent,
    EmptyStateComponent,
    ConfirmDeleteModalComponent,
    ModalComponent,
    TemplatePreviewModalComponent,
    TableComponent,
    SpinnerComponent,
    PaginationComponent,
    DropdownFilterComponent,
  ],
  providers: [FormTemplatesStore],
  templateUrl: './feedback-templates-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeedbackTemplatesPageComponent implements OnInit {
  protected readonly store = inject(FormTemplatesStore);
  private readonly _templateService = inject(FormTemplateService);
  private readonly _router = inject(Router);

  protected readonly statusOptions = FEEDBACK_TEMPLATE_STATUS_OPTIONS;
  protected readonly availabilityOptions = FEEDBACK_TEMPLATE_AVAILABILITY_OPTIONS;
  protected readonly columns = FEEDBACK_TEMPLATE_COLUMNS;
  protected readonly statusConfig = FEEDBACK_TEMPLATE_STATUS_CONFIG;
  protected readonly publishConfirmMessage = PUBLISH_TEMPLATE_CONFIRM_MESSAGE;

  public ngOnInit(): void {
    this._templateService.loadIfNeeded();
  }

  protected readonly rowActions = computed((): TableRowAction<FormTemplate>[] => [
    { label: 'Preview', handler: (t) => void this.store.openPreview(t.id) },
    {
      label: 'View Responses',
      handler: (t) =>
        void this._router.navigate(['/configurations/feedback-templates', t.id, 'responses']),
      show: (t) => t.status !== 'DRAFT',
    },
    {
      label: 'Edit',
      handler: (t) => void this._router.navigate(['/configurations/feedback-templates', t.id]),
    },
    {
      label: 'Publish',
      handler: (t) => this.store.openPublishConfirm(t.id),
      show: (t) => t.status === 'DRAFT',
    },
    {
      label: 'New Version',
      handler: (t) => void this.createNewVersion(t.id),
      show: (t) => t.status === 'PUBLISHED',
    },
    {
      label: 'Activate',
      handler: (t) => this.store.openActivateConfirm(t.id),
      show: (t) => t.status === 'PUBLISHED' && !t.isActive,
    },
    {
      label: 'Deactivate',
      handler: (t) => void this.store.deactivateTemplate(t.id),
      show: (t) => t.isActive,
    },
    {
      label: 'Delete',
      handler: (t) => this.store.openDeleteTemplateConfirm(t.id),
      show: (t) => t.status === 'DRAFT',
      danger: true,
    },
  ]);

  protected onStatusFilter(value: string): void {
    void this.store.filterByStatus(value as TemplateStatus | '');
  }

  protected onAvailabilityFilter(value: string): void {
    void this.store.filterByAvailability(value as 'ACTIVE' | 'INACTIVE' | '');
  }

  private async createNewVersion(id: string): Promise<void> {
    const created = await this.store.createVersion(id);
    if (created) {
      await this._router.navigate(['/configurations/feedback-templates', created.id]);
    }
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown]')) {
      this.store.closeMenu();
    }
  }
}
