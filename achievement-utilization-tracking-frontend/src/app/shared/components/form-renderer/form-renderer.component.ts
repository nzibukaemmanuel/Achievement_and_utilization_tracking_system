import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import type { FilterOption } from '@core/types/filter-option.types';
import type { Question } from '@core/types/form-template.types';
import type { AnswerInput } from '@core/types/form-response.types';
import {
  parseChoiceConfig,
  parseMatrixConfig,
  parseNpsConfig,
} from '@helpers/question-config.utils';
import { SATISFACTION_QUESTION_NOTE } from '@core/data/feedback-templates.data';

export type FormRendererMode = 'fill' | 'preview' | 'review';

const EMPTY_ROW_KEY = '';

function answerKey(questionId: string, rowKey: string): string {
  return `${questionId}::${rowKey}`;
}

@Component({
  selector: 'auts-form-renderer',
  imports: [DropdownFilterComponent],
  templateUrl: './form-renderer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormRendererComponent {
  public readonly questions = input.required<readonly Question[]>();
  public readonly mode = input<FormRendererMode>('fill');
  /** Pre-populates answers for read-only `review` mode (e.g. displaying a submitted response). */
  public readonly initialAnswers = input<readonly AnswerInput[]>([]);

  protected readonly sortedQuestions = computed(() =>
    [...this.questions()].sort((a, b) => a.position - b.position),
  );

  protected readonly disabled = computed(() => this.mode() !== 'fill');

  protected readonly satisfactionQuestionNote = SATISFACTION_QUESTION_NOTE;

  private readonly seedValues = computed<Record<string, string>>(() =>
    Object.fromEntries(
      this.initialAnswers().map((a) => [
        answerKey(a.questionId, a.rowKey ?? EMPTY_ROW_KEY),
        a.value,
      ]),
    ),
  );

  public readonly answers = computed<AnswerInput[]>(() =>
    Object.entries(this.values())
      .filter(([, value]) => value !== '')
      .map(([key, value]) => {
        const [questionId, rowKey] = key.split('::');
        return { questionId, rowKey: rowKey === EMPTY_ROW_KEY ? null : rowKey, value };
      }),
  );

  public readonly isValid = computed(() =>
    this.sortedQuestions().every((question) => this.errorFor(question) === null),
  );

  private readonly values = signal<Record<string, string>>({});
  private readonly touchedIds = signal<ReadonlySet<string>>(new Set());

  protected valueFor(question: Question, rowKey: string = EMPTY_ROW_KEY): string {
    const key = answerKey(question.id, rowKey);
    return this.values()[key] ?? this.seedValues()[key] ?? '';
  }

  protected setValue(question: Question, value: string, rowKey: string = EMPTY_ROW_KEY): void {
    const key = answerKey(question.id, rowKey);
    this.values.update((current) => ({ ...current, [key]: value }));
    this.touchedIds.update((current) => new Set(current).add(question.id));
  }

  protected choiceOptions(question: Question): FilterOption[] {
    return parseChoiceConfig(question.config).options.map((option) => ({
      value: option,
      label: option,
    }));
  }

  protected matrixConfig(question: Question) {
    return parseMatrixConfig(question.config);
  }

  protected npsConfig(question: Question) {
    return parseNpsConfig(question.config);
  }

  protected npsScale(question: Question): number[] {
    const { min, max } = this.npsConfig(question);
    return Array.from({ length: max - min + 1 }, (_, index) => min + index);
  }

  protected errorFor(question: Question): string | null {
    if (!question.required) return null;
    if (question.type === 'MATRIX') {
      const { rows } = this.matrixConfig(question);
      const allRowsAnswered = rows.every((row) => this.valueFor(question, row) !== '');
      return allRowsAnswered ? null : 'Please answer every row.';
    }
    return this.valueFor(question) === '' ? 'This question is required.' : null;
  }

  protected showError(question: Question): boolean {
    return this.touchedIds().has(question.id) && this.errorFor(question) !== null;
  }

  public markAllTouched(): void {
    this.touchedIds.set(new Set(this.questions().map((question) => question.id)));
  }
}
