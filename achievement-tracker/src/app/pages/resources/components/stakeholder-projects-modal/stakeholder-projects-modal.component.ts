import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import {
  CheckboxDropdownComponent,
  CheckboxDropdownItem,
} from '@shared/components/checkbox-dropdown/checkbox-dropdown.component';
import { ProjectsService } from '@core/services/resources/projects.service';
import { StakeholdersService } from '@core/services/resources/stakeholders.service';
import { ProjectType } from '@core/enum/project-type.enum';
import type { Stakeholder } from '@core/types/stakeholder.types';
import type { Project } from '@core/types/project.types';
import { toInitials } from '@helpers/string.utils';

@Component({
  selector: 'auts-stakeholder-projects-modal',
  imports: [
    ButtonComponent,
    SpinnerComponent,
    CheckboxDropdownComponent,
    IconComponent,
    NgTemplateOutlet,
  ],
  providers: [ProjectsService],
  templateUrl: './stakeholder-projects-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closed.emit()',
  },
})
export class StakeholderProjectsModalComponent implements OnInit {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly projectsSvc = inject(ProjectsService);
  private readonly stakeholdersSvc = inject(StakeholdersService);

  public readonly stakeholder = input.required<Stakeholder>();
  public readonly closed = output<void>();

  protected readonly loading = signal(false);
  protected readonly isManaging = signal(false);
  protected readonly toInitials = toInitials;
  private readonly allProjects = signal<Project[]>([]);

  protected readonly attachedProjectIds = computed(() => new Set(this.stakeholder().projectIds));

  protected readonly attachedProjects = computed(() =>
    this.allProjects().filter((p) => this.attachedProjectIds().has(p.id)),
  );

  protected readonly projectItems = computed((): CheckboxDropdownItem[] =>
    this.allProjects()
      .filter((p) => p.type === ProjectType.Internal)
      .map((p) => ({ id: p.id, name: p.name })),
  );

  public ngOnInit(): void {
    void this.loadProjects();
  }

  private async loadProjects(): Promise<void> {
    this.loading.set(true);
    this.allProjects.set(await this.projectsSvc.getAllProjects());
    this.loading.set(false);
  }

  protected async onProjectsApplied(selectedIds: Set<string>): Promise<void> {
    const stakeholderId = this.stakeholder().id;
    const currentIds = this.attachedProjectIds();
    const toAttach = [...selectedIds].filter((id) => !currentIds.has(id));
    const toDetach = [...currentIds].filter((id) => !selectedIds.has(id));
    if (toAttach.length) await this.stakeholdersSvc.attachToProjects(stakeholderId, toAttach);
    if (toDetach.length) await this.stakeholdersSvc.detachFromProjects(stakeholderId, toDetach);
  }

  protected async onRemoveProject(projectId: string): Promise<void> {
    await this.stakeholdersSvc.detachFromProjects(this.stakeholder().id, [projectId]);
  }

  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;
    const host = this.elementRef.nativeElement as HTMLElement;
    if (!host.contains(target)) return;
    const content = host.querySelector('[data-modal-content]');
    if (content?.contains(target)) return;
    const dropdownPanel = host.querySelector('[data-dropdown-panel]');
    if (dropdownPanel?.contains(target)) return;
    this.closed.emit();
  }
}
