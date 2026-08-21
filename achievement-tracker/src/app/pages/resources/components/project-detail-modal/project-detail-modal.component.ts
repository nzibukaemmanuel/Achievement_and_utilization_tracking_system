import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { EmployeesService } from '@core/services/resources/employees.service';
import { ResourcesStore } from '@store/resources.store';
import { PROJECT_TYPE_LABELS } from '@core/data/resource.data';
import { formatStartDate } from '@helpers/date.utils';
import type { Project } from '@core/types/project.types';

@Component({
  selector: 'auts-project-detail-modal',
  imports: [ButtonComponent],
  templateUrl: './project-detail-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'modalClose.emit()',
  },
})
export class ProjectDetailModalComponent implements OnInit {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly employeesSvc = inject(EmployeesService);
  private readonly resourcesStore = inject(ResourcesStore);

  public readonly project = input.required<Project>();
  public readonly modalClose = output<void>();

  protected readonly projectTypeLabel = computed(() => {
    const type = this.project().type;
    return type ? (PROJECT_TYPE_LABELS[type] ?? type) : '—';
  });

  protected readonly startDateLabel = computed(() => {
    const startDate = this.project().startDate;
    return startDate ? formatStartDate(startDate) : '—';
  });

  protected readonly endDateLabel = computed(() => {
    const endDate = this.project().endDate;
    return endDate ? formatStartDate(endDate) : '—';
  });

  protected readonly employeesOnboardCount = computed(
    () =>
      new Set(
        this.employeesSvc
          .assignments()
          .filter((a) => a.project.id === this.project().id && a.status === 'ACTIVE')
          .map((a) => a.employee.id),
      ).size,
  );

  public ngOnInit(): void {
    void this.resourcesStore.loadTab('employees');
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
