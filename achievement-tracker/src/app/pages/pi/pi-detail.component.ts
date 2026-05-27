import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { ComingSoonComponent } from '@shared/components/coming-soon/coming-soon.component';
import { IconComponent } from '@shared/components/icon/icon.component';
import { TableComponent } from '@shared/components/table/table.component';
import { DropdownMenuComponent } from '@shared/components/dropdown-menu/dropdown-menu.component';
import { CardComponent } from '@shared/components/card/card.component';
import { UploadProjectScoresModalComponent } from '@pages/pi/upload-project-scores-modal/upload-project-scores-modal.component';
import { AddProjectScoresModalComponent } from '@pages/pi/add-project-scores-modal/add-project-scores-modal.component';
import { PiDetailStore } from '@store/pi-detail.store';
import type { PiDetailTab } from '@core/types/store.types';
import type { PiProject } from '@core/types/project.types';
import type { TableColumn, TableRowAction } from '@shared/types/table.types';

type Metric = { id: string; name: string; weight: number };

const TABS: readonly { value: PiDetailTab; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'projects', label: 'Projects' },
  { value: 'project-scores', label: 'Project Scores' },
];

@Component({
  selector: 'auts-pi-detail',
  imports: [
    BreadcrumbComponent,
    ButtonComponent,
    CardComponent,
    ComingSoonComponent,
    IconComponent,
    TableComponent,
    DropdownMenuComponent,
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

  protected readonly openBonusDropdownId = signal<string | null>(null);
  protected readonly bonusDropdownPos = signal<{ top: number; left: number }>({ top: 0, left: 0 });
  protected readonly bonusOptions = ['Client', 'Internal Approved', 'Internal Unapproved'] as const;
  protected readonly projectOpenMenuId = signal<string | null>(null);

  protected readonly frameworkColumns: readonly TableColumn<Metric>[] = [
    { header: 'Performance Metrics', cell: (m) => m.name },
    { kind: 'boxed', header: 'Weight', cell: (m) => String(m.weight) },
  ];

  protected readonly projectColumns: readonly TableColumn<PiProject>[] = [
    { header: 'Project Name', cell: (p) => p.name },
    { header: 'Project Type', cell: (p) => p.type },
    {
      kind: 'icon-text',
      header: 'Bonus Eligible',
      cell: (p) => p.bonusEligible,
      icon: 'chevron-down',
      onIconClick: (p, event) => {
        event.stopPropagation();
        const btn = event.currentTarget as HTMLElement;
        const rect = btn.getBoundingClientRect();
        this.bonusDropdownPos.set({ top: rect.bottom + 4, left: rect.left });
        this.openBonusDropdownId.set(this.openBonusDropdownId() === p.id ? null : p.id);
      },
    },
  ];

  protected readonly projectRowActions: readonly TableRowAction<PiProject>[] = [
    { label: 'Add Project Scores', handler: () => this.showAddScoresModal.set(true) },
    { label: 'Add PI Objectives scores', handler: () => {} },
    { label: 'Remove Project', handler: (p) => this.store.removeProject(p.id) },
  ];

  @HostListener('document:click')
  protected closeDropdowns(): void {
    this.openBonusDropdownId.set(null);
    this.projectOpenMenuId.set(null);
  }

  protected selectBonusOption(projectId: string, option: string): void {
    this.store.updateProjectBonusEligible(projectId, option);
    this.openBonusDropdownId.set(null);
  }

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
