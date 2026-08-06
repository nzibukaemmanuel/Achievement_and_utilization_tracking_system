import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  input,
  output,
  viewChild,
} from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { TableComponent, TableColumn } from '@shared/ui-kit/table/table.component';
import { BadgeColor, BadgeComponent } from '@shared/ui-kit/badge/badge.component';
import { QUESTION_TYPE_BADGE_COLOR, questionTypeLabel } from '@core/data/feedback-templates.data';
import { Question, QuestionType } from '@core/types/form-template.types';

@Component({
  selector: 'auts-questions-list',
  imports: [ButtonComponent, TableComponent, BadgeComponent],
  templateUrl: './questions-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestionsListComponent {
  public readonly questions = input.required<readonly Question[]>();
  public readonly locked = input<boolean>(false);

  public readonly editRequest = output<string>();
  public readonly deleteRequest = output<string>();
  public readonly moveUp = output<string>();
  public readonly moveDown = output<string>();

  protected readonly questionTypeLabel = questionTypeLabel;

  protected typeBadgeColor(type: QuestionType): BadgeColor {
    return QUESTION_TYPE_BADGE_COLOR[type];
  }

  private readonly questionCellTpl =
    viewChild.required<TemplateRef<{ $implicit: Question }>>('questionCell');
  private readonly typeCellTpl =
    viewChild.required<TemplateRef<{ $implicit: Question }>>('typeCell');
  private readonly actionCellTpl =
    viewChild.required<TemplateRef<{ $implicit: Question }>>('actionCell');

  protected readonly columns = computed((): TableColumn<Question>[] => [
    {
      kind: 'template',
      header: 'Question',
      templateRef: this.questionCellTpl(),
      colWidth: 'w-6/12',
    },
    {
      kind: 'template',
      header: 'Type',
      templateRef: this.typeCellTpl(),
      colWidth: 'w-2/12',
    },
    {
      kind: 'template',
      header: 'Actions',
      templateRef: this.actionCellTpl(),
      colWidth: 'w-4/12',
    },
  ]);

  protected isFirst(question: Question): boolean {
    return this.questions()[0]?.id === question.id;
  }

  /**
   * The locked satisfaction question (if any) always sits last and is never itself movable
   * (its own move buttons are hidden entirely), so the last *reorderable* question is the
   * effective boundary for disabling "move down" -- moving past the satisfaction question is
   * never actually possible, and treating it as a normal neighbor made that button a silent
   * no-op instead of a disabled one.
   */
  protected isLast(question: Question): boolean {
    const reorderable = this.questions().filter((q) => !q.isSatisfactionQuestion);
    return reorderable.at(-1)?.id === question.id;
  }
}
