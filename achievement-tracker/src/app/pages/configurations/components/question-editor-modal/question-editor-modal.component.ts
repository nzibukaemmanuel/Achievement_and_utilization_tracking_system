import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  WritableSignal,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { ModalComponent } from '@shared/ui-kit/modal/modal.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import type { Question, QuestionInput, QuestionType } from '@core/types/form-template.types';
import { QUESTION_TYPE_OPTIONS } from '@core/data/feedback-templates.data';
import {
  parseChoiceConfig,
  parseMatrixConfig,
  parseNpsConfig,
} from '@helpers/question-config.utils';

const DEFAULT_NPS_MIN = 0;
const DEFAULT_NPS_MAX = 10;
const MIN_CHOICE_OPTIONS = 2;

@Component({
  selector: 'auts-question-editor-modal',
  imports: [ModalComponent, DropdownFilterComponent, IconComponent, ButtonComponent],
  templateUrl: './question-editor-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestionEditorModalComponent implements OnInit {
  public readonly question = input<Question | null>(null);
  public readonly structuralLocked = input<boolean>(false);

  public readonly saved = output<QuestionInput>();
  public readonly cancelled = output<void>();

  protected readonly typeOptions = QUESTION_TYPE_OPTIONS;
  protected readonly isEditMode = computed(() => this.question() !== null);
  protected readonly isSatisfactionQuestion = computed(
    () => this.question()?.isSatisfactionQuestion ?? false,
  );
  protected readonly touched = signal(false);

  protected readonly type = signal<QuestionType>('SHORT_TEXT');
  protected readonly label = signal('');
  protected readonly helpText = signal('');
  protected readonly required = signal(true);
  protected readonly choiceOptions = signal<string[]>(['', '']);
  protected readonly matrixRows = signal<string[]>(['']);
  protected readonly matrixColumns = signal<string[]>(['']);
  protected readonly npsMin = signal(DEFAULT_NPS_MIN);
  protected readonly npsMax = signal(DEFAULT_NPS_MAX);
  protected readonly npsMinLabel = signal('');
  protected readonly npsMaxLabel = signal('');

  protected readonly error = computed((): string | null => {
    if (this.isSatisfactionQuestion()) {
      return 'This is the standard satisfaction question and cannot be edited.';
    }
    if (!this.label().trim()) return 'Question label is required.';
    if (this.structuralLocked()) return null;
    const type = this.type();
    if (type === 'DROPDOWN' || type === 'SINGLE_CHOICE') {
      const options = this.nonEmpty(this.choiceOptions());
      if (options.length < MIN_CHOICE_OPTIONS) return 'Add at least two options.';
    }
    if (type === 'MATRIX') {
      if (this.nonEmpty(this.matrixRows()).length === 0) return 'Add at least one row.';
      if (this.nonEmpty(this.matrixColumns()).length === 0) return 'Add at least one column.';
    }
    if (type === 'NPS' && this.npsMin() >= this.npsMax()) {
      return 'Minimum must be less than maximum.';
    }
    return null;
  });

  protected readonly canSave = computed(() => this.error() === null);

  protected readonly labelHasError = computed(
    () => !this.isSatisfactionQuestion() && !this.label().trim(),
  );

  protected readonly npsRangeHasError = computed(
    () => this.type() === 'NPS' && this.npsMin() >= this.npsMax(),
  );

  public ngOnInit(): void {
    const question = this.question();
    if (!question) return;
    this.type.set(question.type);
    this.label.set(question.label);
    this.helpText.set(question.helpText ?? '');
    this.required.set(question.required);
    if (question.type === 'DROPDOWN' || question.type === 'SINGLE_CHOICE') {
      const { options } = parseChoiceConfig(question.config);
      this.choiceOptions.set(options.length ? options : ['', '']);
    } else if (question.type === 'MATRIX') {
      const { rows, columns } = parseMatrixConfig(question.config);
      this.matrixRows.set(rows.length ? rows : ['']);
      this.matrixColumns.set(columns.length ? columns : ['']);
    } else if (question.type === 'NPS') {
      const { min, max, minLabel, maxLabel } = parseNpsConfig(question.config);
      this.npsMin.set(min);
      this.npsMax.set(max);
      this.npsMinLabel.set(minLabel ?? '');
      this.npsMaxLabel.set(maxLabel ?? '');
    }
  }

  protected addItem(list: WritableSignal<string[]>): void {
    list.update((items) => [...items, '']);
  }

  protected removeItem(list: WritableSignal<string[]>, index: number): void {
    list.update((items) => items.filter((_, i) => i !== index));
  }

  protected setItem(list: WritableSignal<string[]>, index: number, value: string): void {
    list.update((items) => items.map((v, i) => (i === index ? value : v)));
  }

  protected onConfirm(): void {
    this.touched.set(true);
    if (!this.canSave()) return;
    const structuralFields = this.structuralLocked()
      ? {}
      : { required: this.required(), config: this.buildConfig() };
    this.saved.emit({
      type: this.type(),
      label: this.label().trim(),
      helpText: this.helpText().trim() || undefined,
      ...structuralFields,
    });
  }

  protected onCancel(): void {
    this.cancelled.emit();
  }

  private nonEmpty(items: readonly string[]): string[] {
    return items.map((item) => item.trim()).filter(Boolean);
  }

  private buildConfig(): string | undefined {
    const type = this.type();
    if (type === 'DROPDOWN' || type === 'SINGLE_CHOICE') {
      return JSON.stringify({ options: this.nonEmpty(this.choiceOptions()) });
    }
    if (type === 'MATRIX') {
      return JSON.stringify({
        rows: this.nonEmpty(this.matrixRows()),
        columns: this.nonEmpty(this.matrixColumns()),
      });
    }
    if (type === 'NPS') {
      return JSON.stringify({
        min: this.npsMin(),
        max: this.npsMax(),
        ...(this.npsMinLabel().trim() ? { minLabel: this.npsMinLabel().trim() } : {}),
        ...(this.npsMaxLabel().trim() ? { maxLabel: this.npsMaxLabel().trim() } : {}),
      });
    }
    return undefined;
  }
}
