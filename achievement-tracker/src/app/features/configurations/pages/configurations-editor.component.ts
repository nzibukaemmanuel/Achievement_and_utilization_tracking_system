import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonComponent } from '@shared/components/button/button.component';
import { CheckboxDropdownComponent } from '@shared/components/checkbox-dropdown/checkbox-dropdown.component';
import { IconComponent } from '@shared/components/icon/icon.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { TooltipComponent } from '@shared/components/tooltip/tooltip.component';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/breadcrumb/breadcrumb.component';
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { MetricsTableComponent } from '@configurations/components/metrics-table/metrics-table.component';
import { ConfigurationsEditorStore } from '@store/configurations-editor.store';
import { validateFrameworkName } from '@core/validators/string.validators';

@Component({
  selector: 'auts-configurations-editor',
  imports: [
    ButtonComponent,
    CheckboxDropdownComponent,
    IconComponent,
    PaginationComponent,
    TooltipComponent,
    BreadcrumbComponent,
    AddModalComponent,
    ConfirmDeleteModalComponent,
    MetricsTableComponent,
  ],
  providers: [ConfigurationsEditorStore],
  templateUrl: './configurations-editor.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationsEditorComponent {
  protected readonly store = inject(ConfigurationsEditorStore);
  protected readonly validateFrameworkName = validateFrameworkName;

  public readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Scoring Framework', routerLink: '/configurations' },
    { label: 'Create Framework' },
  ];
}
