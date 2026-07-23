import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormResponseService } from '@core/services/form-responses/form-response.service';
import { FormTemplateService } from '@core/services/form-templates/form-template.service';
import { PiService } from '@core/services/pi/pi.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { ToastService } from '@core/services/toast/toast.service';
import { FORM_RESPONSE_COLUMNS } from '@core/data/form-response.data';
import type { FilterOption } from '@core/types/filter-option.types';
import type { TableRowAction } from '@core/types/table.types';
import type { Question } from '@core/types/form-template.types';
import type { AnswerInput, FormResponse } from '@core/types/form-response.types';
import type { ProjectFeedbackScore } from '@core/types/pi.types';
import { usePagination } from '@helpers/pagination.utils';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/breadcrumb/breadcrumb.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { ResponseDetailModalComponent } from '@pages/configurations/components/response-detail-modal/response-detail-modal.component';

const RESPONSE_LOAD_PAGE_SIZE = 500;

export type ProjectScoreRow = { projectId: string; projectName: string; score: number | null };

@Component({
  selector: 'auts-feedback-template-responses-page',
  imports: [
    BreadcrumbComponent,
    SearchBarComponent,
    EmptyStateComponent,
    ButtonComponent,
    SpinnerComponent,
    PaginationComponent,
    DropdownFilterComponent,
    TableComponent,
    ResponseDetailModalComponent,
  ],
  providers: [ProjectsService],
  templateUrl: './feedback-template-responses-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeedbackTemplateResponsesPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  protected readonly svc = inject(FormResponseService);
  private readonly templateService = inject(FormTemplateService);
  protected readonly piService = inject(PiService);
  private readonly projectsService = inject(ProjectsService);
  private readonly toast = inject(ToastService);

  protected readonly templateId = this.route.snapshot.paramMap.get('id') ?? '';
  protected readonly columns = FORM_RESPONSE_COLUMNS;

  protected readonly searchQuery = signal('');
  protected readonly piFilter = signal('');
  protected readonly detailOpenId = signal<string | null>(null);
  protected readonly openMenuId = signal<string | null>(null);
  protected readonly projectScores = signal<ProjectScoreRow[]>([]);
  protected readonly scoresLoading = signal(false);

  protected readonly templateTitle = computed(
    () => this.templateService.templates().find((t) => t.id === this.templateId)?.title ?? '',
  );

  protected readonly breadcrumbs = computed((): BreadcrumbItem[] => [
    { label: 'Feedback Templates', routerLink: '/configurations/feedback-templates' },
    { label: this.templateTitle() },
    { label: 'Responses' },
  ]);

  protected readonly piOptions = computed((): FilterOption[] => {
    const seen = new Map<string, string>();
    for (const r of this.svc.responses()) seen.set(r.piPeriodId, r.piPeriodCode);
    const computing = this.piService.computingPeriod();
    if (computing) seen.set(computing.id, computing.code);
    return [
      { value: '', label: 'All PI Periods' },
      ...Array.from(seen, ([value, label]) => ({ value, label })),
    ];
  });

  protected readonly filteredResponses = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const pi = this.piFilter();
    return this.svc.responses().filter((r) => {
      if (pi && r.piPeriodId !== pi) return false;
      if (!q) return true;
      return (
        r.stakeholderName.toLowerCase().includes(q) ||
        r.stakeholderEmail.toLowerCase().includes(q) ||
        r.projectName.toLowerCase().includes(q)
      );
    });
  });

  protected readonly pagination = usePagination(this.filteredResponses);
  protected readonly hasResponses = computed(() => this.filteredResponses().length > 0);

  protected readonly rowActions = computed((): TableRowAction<FormResponse>[] => [
    { label: 'View Answers', handler: (r) => this.openDetail(r.id) },
  ]);

  protected readonly detailQuestions = computed((): Question[] => {
    const seen = new Map<string, Question>();
    for (const a of this.svc.detail()?.answers ?? []) seen.set(a.question.id, a.question);
    return Array.from(seen.values());
  });

  protected readonly detailAnswers = computed((): AnswerInput[] =>
    (this.svc.detail()?.answers ?? []).map((a) => ({
      questionId: a.question.id,
      rowKey: a.rowKey === '' ? null : a.rowKey,
      value: a.value,
    })),
  );

  public ngOnInit(): void {
    void this.svc.loadForTemplate(this.templateId, 0, RESPONSE_LOAD_PAGE_SIZE);
    void this.initComputingPeriod();
  }

  protected async onComputeScores(): Promise<void> {
    const computing = this.piService.computingPeriod();
    if (!computing) return;
    await this.refreshProjectScores(computing.id, true);
  }

  protected onSearch(value: string): void {
    this.searchQuery.set(value);
    this.pagination.reset();
  }

  protected onPiFilter(value: string): void {
    this.piFilter.set(value);
    this.pagination.reset();
  }

  protected openDetail(id: string): void {
    this.detailOpenId.set(id);
    void this.svc.loadDetail(id);
  }

  protected closeDetail(): void {
    this.detailOpenId.set(null);
    this.svc.clearDetail();
  }

  protected toggleMenu(id: string): void {
    this.openMenuId.update((current) => (current === id ? null : id));
  }

  protected closeMenu(): void {
    this.openMenuId.set(null);
  }

  private async initComputingPeriod(): Promise<void> {
    await this.piService.load();
    const computing = this.piService.computingPeriod();
    if (!computing) return;
    this.piFilter.set(computing.id);
    await this.refreshProjectScores(computing.id, false);
  }

  private async refreshProjectScores(piPeriodId: string, compute: boolean): Promise<void> {
    this.scoresLoading.set(true);
    try {
      await this.projectsService.loadByPiPeriod(piPeriodId);
      const scores = compute
        ? await this.piService.computeProjectFeedbackScores(piPeriodId)
        : await this.piService.getProjectFeedbackScores(piPeriodId);
      this.projectScores.set(this.mergeProjectScores(scores));
      if (compute) this.toast.success('Feedback scores computed successfully.');
    } finally {
      this.scoresLoading.set(false);
    }
  }

  private mergeProjectScores(scores: ProjectFeedbackScore[]): ProjectScoreRow[] {
    const scoreByProjectId = new Map(scores.map((s) => [s.project.id, s.score]));
    return this.projectsService.projects().map((p) => ({
      projectId: p.id,
      projectName: p.name,
      score: scoreByProjectId.get(p.id) ?? null,
    }));
  }
}
