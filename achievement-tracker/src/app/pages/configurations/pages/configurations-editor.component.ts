import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { CheckboxDropdownComponent } from '@shared/components/checkbox-dropdown/checkbox-dropdown.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { TooltipComponent } from '@shared/ui-kit/tooltip/tooltip.component';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/breadcrumb/breadcrumb.component';
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { MetricsTableComponent } from '@pages/configurations/components/metrics-table/metrics-table.component';
import { ConfigurationsEditorStore } from '@store/configurations-editor.store';
import { validateFrameworkName } from '@helpers/string.validators';
import type { PerformanceMetric } from '@core/types/configuration.types';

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
export class ConfigurationsEditorComponent implements OnInit {
  protected readonly store = inject(ConfigurationsEditorStore);
  protected readonly validateFrameworkName = validateFrameworkName;

  public readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Scoring Framework', routerLink: '/configurations' },
    { label: 'Create Framework' },
  ];

  public ngOnInit(): void {
    this.store.init();
  }

  protected readonly canRemove = (m: PerformanceMetric): boolean => m.name !== 'PI Objectives';
}
