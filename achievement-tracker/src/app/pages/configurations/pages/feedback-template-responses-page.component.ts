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
import { FORM_RESPONSE_COLUMNS } from '@core/data/form-response.data';
import type { FilterOption } from '@core/types/filter-option.types';
import { usePagination } from '@helpers/pagination.utils';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/breadcrumb/breadcrumb.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';

const RESPONSE_LOAD_PAGE_SIZE = 500;

@Component({
  selector: 'auts-feedback-template-responses-page',
  imports: [
    BreadcrumbComponent,
    SearchBarComponent,
    EmptyStateComponent,
    SpinnerComponent,
    PaginationComponent,
    DropdownFilterComponent,
    TableComponent,
  ],
  templateUrl: './feedback-template-responses-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeedbackTemplateResponsesPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  protected readonly svc = inject(FormResponseService);
  private readonly templateService = inject(FormTemplateService);

  protected readonly templateId = this.route.snapshot.paramMap.get('id') ?? '';
  protected readonly columns = FORM_RESPONSE_COLUMNS;

  protected readonly searchQuery = signal('');
  protected readonly piFilter = signal('');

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

  public ngOnInit(): void {
    void this.svc.loadForTemplate(this.templateId, 0, RESPONSE_LOAD_PAGE_SIZE);
  }

  protected onSearch(value: string): void {
    this.searchQuery.set(value);
    this.pagination.reset();
  }

  protected onPiFilter(value: string): void {
    this.piFilter.set(value);
    this.pagination.reset();
  }
}
