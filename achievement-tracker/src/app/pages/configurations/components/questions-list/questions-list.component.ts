import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { BadgeComponent } from '@shared/ui-kit/badge/badge.component';
import { QUESTION_TYPE_BADGE_COLOR, questionTypeLabel } from '@core/data/feedback-templates.data';
import { Question } from '@core/types/form-template.types';

@Component({
  selector: 'auts-questions-list',
  imports: [ButtonComponent, IconComponent, BadgeComponent, DragDropModule],
  templateUrl: './questions-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestionsListComponent {
  public readonly questions = input.required<readonly Question[]>();
  public readonly locked = input<boolean>(false);

  public readonly editRequest = output<string>();
  public readonly deleteRequest = output<string>();
  public readonly reordered = output<string[]>();

  protected readonly questionTypeLabel = questionTypeLabel;
  protected readonly typeBadgeColor = QUESTION_TYPE_BADGE_COLOR;

  protected readonly reorderableQuestions = computed(() =>
    this.questions().filter((q) => !q.isSatisfactionQuestion),
  );

  protected readonly satisfactionQuestion = computed(
    () => this.questions().find((q) => q.isSatisfactionQuestion) ?? null,
  );

  protected onDrop(event: CdkDragDrop<Question[]>): void {
    const reordered = [...this.reorderableQuestions()];
    moveItemInArray(reordered, event.previousIndex, event.currentIndex);
    const orderedIds = reordered.map((q) => q.id);
    const satisfaction = this.satisfactionQuestion();
    if (satisfaction) orderedIds.push(satisfaction.id);
    this.reordered.emit(orderedIds);
  }
}
