import { Injectable, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { GqlQuestion, Question, QuestionInput } from '@core/types/form-template.types';
import {
  ADD_QUESTION,
  UPDATE_QUESTION,
  DELETE_QUESTION,
  REORDER_QUESTIONS,
} from '@graphql/mutations/form-template.mutations';
import type {
  AddQuestionResponse,
  AddQuestionVars,
  UpdateQuestionResponse,
  UpdateQuestionVars,
  DeleteQuestionResponse,
  ReorderQuestionsResponse,
  ReorderQuestionsVars,
} from '@core/types/form-template.types';
import { GqlWithId } from '@core/types/gql-page.types';

export function mapGqlQuestion(gql: GqlQuestion): Question {
  return {
    id: gql.id,
    type: gql.type,
    label: gql.label,
    helpText: gql.helpText,
    required: gql.required,
    position: gql.position,
    config: gql.config,
    isSatisfactionQuestion: gql.isSatisfactionQuestion,
  };
}

@Injectable({ providedIn: 'root' })
export class QuestionService {
  private readonly _apollo = inject(Apollo);

  public async add(formTemplateId: string, input: QuestionInput): Promise<Question> {
    const result = await firstValueFrom(
      this._apollo.mutate<AddQuestionResponse, AddQuestionVars>({
        mutation: ADD_QUESTION,
        variables: { input: { ...input, formTemplateId } },
      }),
    );
    if (!result.data?.addQuestion) {
      throw new Error('Failed to add question.');
    }
    return mapGqlQuestion(result.data.addQuestion);
  }

  public async update(questionId: string, input: Partial<QuestionInput>): Promise<Question> {
    const result = await firstValueFrom(
      this._apollo.mutate<UpdateQuestionResponse, UpdateQuestionVars>({
        mutation: UPDATE_QUESTION,
        variables: { input: { questionId, ...input } },
      }),
    );
    if (!result.data?.updateQuestion) {
      throw new Error('Failed to update question.');
    }
    return mapGqlQuestion(result.data.updateQuestion);
  }

  public async delete(id: string): Promise<void> {
    await firstValueFrom(
      this._apollo.mutate<DeleteQuestionResponse, GqlWithId>({
        mutation: DELETE_QUESTION,
        variables: { id },
      }),
    );
  }

  public async reorder(formTemplateId: string, orderedQuestionIds: string[]): Promise<Question[]> {
    const result = await firstValueFrom(
      this._apollo.mutate<ReorderQuestionsResponse, ReorderQuestionsVars>({
        mutation: REORDER_QUESTIONS,
        variables: { input: { formTemplateId, orderedQuestionIds } },
      }),
    );
    if (!result.data?.reorderQuestions) {
      throw new Error('Failed to reorder questions.');
    }
    return result.data.reorderQuestions.map(mapGqlQuestion);
  }
}
