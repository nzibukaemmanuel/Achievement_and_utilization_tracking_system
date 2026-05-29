import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  TemplateRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { ComingSoonComponent } from '@shared/components/coming-soon/coming-soon.component';
import { IconComponent } from '@shared/components/icon/icon.component';
import { TableComponent, TableColumn } from '@shared/components/table/table.component';
import { UploadProjectScoresModalComponent } from '@pages/pi/upload-project-scores-modal/upload-project-scores-modal.component';
import { AddProjectScoresModalComponent } from '@pages/pi/add-project-scores-modal/add-project-scores-modal.component';
import { PiDetailStore } from '@store/pi-detail.store';
import type { PiDetailTab } from '@core/types/store.types';
import { TABS } from '@core/data/pi.data';

@Component({
  selector: 'auts-pi-detail',
  imports: [
    BreadcrumbComponent,
    ButtonComponent,
    ComingSoonComponent,
    IconComponent,
    TableComponent,
    UploadProjectScoresModalComponent,
    AddProjectScoresModalComponent,
  ],
  providers: [PiDetailStore],
  templateUrl: './pi-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  protected readonly store = inject(PiDetailStore);
  protected readonly tabs = TABS;
  protected readonly showUploadModal = signal(false);
  protected readonly showAddScoresModal = signal(false);

  private readonly weightTpl =
    viewChild.required<TemplateRef<{ $implicit: { id: string; name: string; weight: number } }>>(
      'weightTpl',
    );

  public readonly scoringColumns = (): readonly TableColumn<{
    id: string;
    name: string;
    weight: number;
  }>[] => [
    { header: 'Performance Metrics', cell: (m) => m.name, colWidth: 'w-1/2' },
    { kind: 'template', header: 'Weight', templateRef: this.weightTpl(), colWidth: 'w-1/2' },
  ];

  public ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.store.load(id);
  }

  protected tabClass(tab: PiDetailTab): string {
    const base =
      'flex flex-1 flex-col items-center justify-center px-4 py-3 font-inter text-sm font-medium text-brandDarkBlue transition-colors';
    return this.store.activeTab() === tab
      ? `${base} -mb-px border-b-2 border-brandDarkBlue-800`
      : base;
  }
}
