import { GqlPage, PageInput } from './gql-page.types';

// ── UI / display layer ────────────────────────────────────────────────────────

export type TemplateStatus = 'DRAFT' | 'PUBLISHED';

export type QuestionType =
  | 'SHORT_TEXT'
  | 'LONG_TEXT'
  | 'DROPDOWN'
  | 'SINGLE_CHOICE'
  | 'MATRIX'
  | 'NPS';

export interface Question {
  id: string;
  type: QuestionType;
  label: string;
  helpText: string | null;
  required: boolean;
  position: number;
  config: string | null;
  isSatisfactionQuestion: boolean;
}

export interface FormTemplate {
  id: string;
  lineageId: string;
  parentVersionId: string | null;
  title: string;
  description: string | null;
  status: TemplateStatus;
  version: number;
  isActive: boolean;
  createdBy: string;
  questions: Question[];
  createdAt: string;
}

// ── Gql-mirror layer ───────────────────────────────────────────────────────────

export type GqlQuestion = {
  id: string;
  type: QuestionType;
  label: string;
  helpText: string | null;
  required: boolean;
  position: number;
  config: string | null;
  isSatisfactionQuestion: boolean;
};

export type GqlFormTemplate = {
  id: string;
  lineageId: string;
  parentVersion?: { id: string } | null;
  title: string;
  description: string | null;
  status: TemplateStatus;
  version: number;
  isActive: boolean;
  createdBy: { id: string; fullName: string };
  questions: GqlQuestion[];
  createdAt: string | null;
};

export type FormTemplatePageInput = {
  title?: string;
  status?: TemplateStatus;
  isActive?: boolean;
  page?: PageInput;
};

export type QuestionInput = {
  type: QuestionType;
  label: string;
  helpText?: string;
  required?: boolean;
  config?: string;
};

// ── Question `config` JSON shapes (opaque `String` on the wire, no backend-enforced schema) ───

export type ChoiceConfig = { options: string[] };

export type MatrixConfig = { rows: string[]; columns: string[] };

export type NpsConfig = { min: number; max: number; minLabel?: string; maxLabel?: string };

// ── Query/mutation types ───────────────────────────────────────────────────────

export type GetFormTemplatesResponse = {
  formTemplates: GqlPage<GqlFormTemplate>;
};

export type GetFormTemplatesVars = {
  input: FormTemplatePageInput;
};

export type GetFormTemplateResponse = {
  formTemplate: GqlFormTemplate;
};

export type CreateFormTemplateResponse = {
  createFormTemplate: GqlFormTemplate;
};

export type CreateFormTemplateVars = {
  input: { title: string; description?: string };
};

export type UpdateFormTemplateResponse = {
  updateFormTemplate: GqlFormTemplate;
};

export type UpdateFormTemplateVars = {
  id: string;
  input: { title?: string; description?: string };
};

export type PublishFormTemplateResponse = {
  publishFormTemplate: GqlFormTemplate;
};

export type CreateFormTemplateVersionResponse = {
  createFormTemplateVersion: GqlFormTemplate;
};

export type ActivateFormTemplateResponse = {
  activateFormTemplate: GqlFormTemplate;
};

export type DeactivateFormTemplateResponse = {
  deactivateFormTemplate: GqlFormTemplate;
};

export type DeleteFormTemplateResponse = {
  deleteFormTemplate: { message: string };
};

export type AddQuestionResponse = {
  addQuestion: GqlQuestion;
};

export type AddQuestionVars = {
  input: QuestionInput & { formTemplateId: string };
};

export type UpdateQuestionResponse = {
  updateQuestion: GqlQuestion;
};

export type UpdateQuestionVars = {
  input: {
    questionId: string;
    label?: string;
    helpText?: string;
    required?: boolean;
    config?: string;
  };
};

export type DeleteQuestionResponse = {
  deleteQuestion: { message: string };
};

export type ReorderQuestionsResponse = {
  reorderQuestions: GqlQuestion[];
};

export type ReorderQuestionsVars = {
  input: { formTemplateId: string; orderedQuestionIds: string[] };
};
