import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  OnInit,
  output,
} from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import {
  CheckboxDropdownComponent,
  CheckboxDropdownItem,
} from '@shared/components/checkbox-dropdown/checkbox-dropdown.component';
import { Project } from '@core/types/project.types';
import { PROJECT_TYPE_LABELS } from '@core/data/resource.data';
import { StakeholdersService } from '@core/services/resources/stakeholders.service';
import { UserService } from '@core/services/user/user.service';
import { ADMIN_AND_DELIVERY_COACH, hasRole } from '@helpers/permissions';

@Component({
  selector: 'auts-project-detail-modal',
  imports: [ButtonComponent, CheckboxDropdownComponent],
  templateUrl: './project-detail-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'modalClose.emit()',
  },
})
export class ProjectDetailModalComponent implements OnInit {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  protected readonly stakeholdersSvc = inject(StakeholdersService);
  private readonly userSvc = inject(UserService);

  public readonly project = input.required<Project>();
  public readonly modalClose = output<void>();

  protected readonly bonusEligibleLabel = computed(() =>
    this.project().bonusEligibility === 'Internal Unapproved' ? 'No' : 'Yes',
  );

  protected readonly projectTypeLabel = computed(() => {
    const type = this.project().type;
    return type ? (PROJECT_TYPE_LABELS[type] ?? type) : '—';
  });

  protected readonly canManageStakeholders = computed(() =>
    hasRole(this.userSvc.role(), ADMIN_AND_DELIVERY_COACH),
  );

  protected readonly attachedStakeholders = computed(() =>
    this.stakeholdersSvc.stakeholders().filter((s) => s.projectIds.includes(this.project().id)),
  );

  protected readonly attachedStakeholderIds = computed(
    () => new Set(this.attachedStakeholders().map((s) => s.id)),
  );

  protected readonly stakeholderItems = computed((): CheckboxDropdownItem[] =>
    this.stakeholdersSvc.stakeholders().map((s) => ({ id: s.id, name: s.name })),
  );

  public ngOnInit(): void {
    if (this.stakeholdersSvc.stakeholders().length === 0) {
      void this.stakeholdersSvc.load();
    }
  }

  protected async onStakeholdersApplied(selectedIds: Set<string>): Promise<void> {
    const projectId = this.project().id;
    const currentIds = this.attachedStakeholderIds();
    const toAttach = [...selectedIds].filter((id) => !currentIds.has(id));
    const toDetach = [...currentIds].filter((id) => !selectedIds.has(id));
    await Promise.all([
      ...toAttach.map((id) => this.stakeholdersSvc.attachToProjects(id, [projectId])),
      ...toDetach.map((id) => this.stakeholdersSvc.detachFromProjects(id, [projectId])),
    ]);
  }

  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;
    const host = this.elementRef.nativeElement as HTMLElement;
    if (!host.contains(target)) return;
    const content = host.querySelector('[data-modal-content]');
    if (content?.contains(target)) return;
    this.modalClose.emit();
  }
}
