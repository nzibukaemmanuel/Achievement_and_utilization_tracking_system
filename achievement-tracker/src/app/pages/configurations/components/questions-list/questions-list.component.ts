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
import { questionTypeLabel } from '@core/data/feedback-templates.data';
import { Question } from '@core/types/form-template.types';

@Component({
  selector: 'auts-questions-list',
  imports: [ButtonComponent, TableComponent],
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

  protected isLast(question: Question): boolean {
    return this.questions().at(-1)?.id === question.id;
  }
}
