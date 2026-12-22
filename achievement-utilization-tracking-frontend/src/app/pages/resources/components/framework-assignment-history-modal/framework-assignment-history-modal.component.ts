import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import {
  CheckboxDropdownComponent,
  type CheckboxDropdownItem,
} from '@shared/components/checkbox-dropdown/checkbox-dropdown.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { PI_STATUS_LABELS } from '@core/data/pi.data';
import type {
  ProjectAssignmentScores,
  ProjectFrameworkHistoryRow,
} from '@core/types/project.types';
import {
  filterHistoryMetrics,
  isFilteringHistory,
  NO_HISTORY_FILTERS,
  type HistoryFilters,
} from '@helpers/framework-history-filter.utils';
import type { AssignmentScoresStatus } from '@core/types/store.types';

const CURRENT_LABEL = 'Current';
const NO_END_DATE = '—';
const NOT_SCORED = 'Not scored yet';
const NOT_COMPUTED = 'Not computed';
const SCORE_DECIMALS = 100;

type ActiveFilter = { key: string; label: string };
const SEARCH_KEY = 'search';
const MIN_KEY = 'min';
const MAX_KEY = 'max';
const METRIC_KEY_PREFIX = 'metric:';

@Component({
  selector: 'auts-framework-assignment-history-modal',
  imports: [
    ButtonComponent,
    IconComponent,
    SpinnerComponent,
    SearchBarComponent,
    CheckboxDropdownComponent,
  ],
  templateUrl: './framework-assignment-history-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closed.emit()',
  },
})
export class FrameworkAssignmentHistoryModalComponent {
  private readonly _elementRef = inject(ElementRef<HTMLElement>);
  private readonly _dialog = viewChild.required<ElementRef<HTMLElement>>('dialog');

  /** The history row that was clicked. */
  public readonly assignment = input.required<ProjectFrameworkHistoryRow>();
  public readonly status = input.required<AssignmentScoresStatus>();
  public readonly scores = input<ProjectAssignmentScores | null>(null);
  public readonly closed = output<void>();

  protected readonly piStatus = computed(
    () => PI_STATUS_LABELS[this.assignment().status] ?? this.assignment().status,
  );

  protected readonly endDate = computed(() =>
    this.assignment().isCurrent ? CURRENT_LABEL : (this.assignment().endDate ?? NO_END_DATE),
  );

  protected readonly searchTerm = signal('');
  protected readonly selectedMetrics = signal<Set<string>>(new Set());
  protected readonly minScore = signal<number | null>(null);
  protected readonly maxScore = signal<number | null>(null);

  protected readonly rangeInvalid = computed(() => {
    const min = this.minScore();
    const max = this.maxScore();
    return min !== null && max !== null && min > max;
  });

  private readonly _filters = computed<HistoryFilters>(() => ({
    ...NO_HISTORY_FILTERS,
    search: this.searchTerm(),
    metrics: this.selectedMetrics(),
    min: this.minScore(),
    max: this.maxScore(),
  }));

  protected readonly isFiltering = computed(() => isFilteringHistory(this._filters()));

  /** One entry for each filter in use, so each can be cleared on its own. */
  protected readonly activeFilters = computed<ActiveFilter[]>(() => {
    const active: ActiveFilter[] = [];
    const search = this.searchTerm().trim();
    if (search !== '') active.push({ key: SEARCH_KEY, label: `Search: ${search}` });
    for (const name of this.selectedMetrics()) {
      active.push({ key: METRIC_KEY_PREFIX + name, label: name });
    }
    const min = this.minScore();
    if (min !== null) active.push({ key: MIN_KEY, label: `Min score: ${min}` });
    const max = this.maxScore();
    if (max !== null) active.push({ key: MAX_KEY, label: `Max score: ${max}` });
    return active;
  });

  protected readonly hasReplacements = computed(
    () => (this.assignment().replacements ?? []).length > 0,
  );

  /** Every distinct metric name across the current and replaced frameworks. */
  protected readonly metricOptions = computed<CheckboxDropdownItem[]>(() => {
    const names = new Set<string>();
    const add = (scores: ProjectAssignmentScores | null) =>
      scores?.metrics.forEach((metric) => names.add(metric.name));
    add(this.scores());
    (this.assignment().replacements ?? []).forEach((replaced) => add(replaced.scores));
    return [...names].sort((x, y) => x.localeCompare(y)).map((name) => ({ id: name, name }));
  });

  protected readonly metricTriggerLabel = computed(() => {
    const count = this.selectedMetrics().size;
    if (count === 0) return 'All metrics';
    return count === 1 ? '1 metric' : `${count} metrics`;
  });

  protected readonly metrics = computed(() =>
    filterHistoryMetrics(
      this.metricLines(this.scores()),
      [this.assignment().framework, this.assignment().code],
      this._filters(),
    ),
  );

  /** The frameworks replaced in this PI, each with the scores it had when it was replaced. */
  protected readonly replacements = computed(() => {
    return (this.assignment().replacements ?? [])
      .map((replaced) => ({
        id: replaced.id,
        framework: replaced.frameworkName,
        replacedOn: this.formatDay(replaced.replacedAt),
        metrics: filterHistoryMetrics(
          this.metricLines(replaced.scores),
          [replaced.frameworkName, this.assignment().code],
          this._filters(),
        ),
        targetAchievement: this.formatTarget(replaced.scores.targetAchievement),
        computedOn:
          replaced.scores.targetComputedAt === null
            ? null
            : this.formatDay(replaced.scores.targetComputedAt),
      }))
      .filter((replaced) => !this.isFiltering() || replaced.metrics.length > 0);
  });

  /** True when filters are on and neither the current nor a replaced framework matches. */
  protected readonly noMatches = computed(
    () =>
      this.status() === 'loaded' &&
      this.isFiltering() &&
      this.metrics().length === 0 &&
      this.replacements().length === 0,
  );

  /** True when any metric has a score or the Target Achievement was computed. */
  protected readonly hasScores = computed(() => {
    const scores = this.scores();
    return (
      scores !== null &&
      (scores.targetAchievement !== null ||
        scores.metrics.some((metric) => metric.achievedScore !== null))
    );
  });

  protected readonly targetAchievement = computed(() =>
    this.formatTarget(this.scores()?.targetAchievement ?? null),
  );

  protected readonly computedOn = computed(() => {
    const computedAt = this.scores()?.targetComputedAt ?? null;
    return computedAt === null ? null : this.formatDay(computedAt);
  });

  constructor() {
    const opener = document.activeElement;
    inject(DestroyRef).onDestroy(() => {
      if (opener instanceof HTMLElement) opener.focus();
    });
    afterNextRender(() => this._dialog().nativeElement.focus());
  }

  protected clearFilter(key: string): void {
    if (key === SEARCH_KEY) this.searchTerm.set('');
    else if (key === MIN_KEY) this.minScore.set(null);
    else if (key === MAX_KEY) this.maxScore.set(null);
    else if (key.startsWith(METRIC_KEY_PREFIX)) {
      const name = key.slice(METRIC_KEY_PREFIX.length);
      this.selectedMetrics.update((names) => new Set([...names].filter((n) => n !== name)));
    }
  }

  protected resetFilters(): void {
    this.searchTerm.set('');
    this.selectedMetrics.set(new Set());
    this.minScore.set(null);
    this.maxScore.set(null);
  }

  protected setMinScore(raw: string): void {
    this.minScore.set(this.parseScore(raw));
  }

  protected setMaxScore(raw: string): void {
    this.maxScore.set(this.parseScore(raw));
  }

  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;
    const host = this._elementRef.nativeElement as HTMLElement;
    if (!host.contains(target)) return;
    if (host.querySelector('[data-modal-content]')?.contains(target)) return;
    this.closed.emit();
  }

  /** An empty or unreadable field means no bound. */
  private parseScore(raw: string): number | null {
    if (raw.trim() === '') return null;
    const value = Number(raw);
    return Number.isNaN(value) ? null : value;
  }

  private metricLines(scores: ProjectAssignmentScores | null) {
    return (scores?.metrics ?? []).map((metric) => ({
      id: metric.id,
      name: metric.name,
      score: metric.achievedScore === null ? NOT_SCORED : this.round(metric.achievedScore),
      value: metric.achievedScore,
    }));
  }

  private formatTarget(value: number | null): string {
    return value === null ? NOT_COMPUTED : this.round(value);
  }

  private formatDay(iso: string): string {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  private round(value: number): string {
    return String(Math.round(value * SCORE_DECIMALS) / SCORE_DECIMALS);
  }
}
