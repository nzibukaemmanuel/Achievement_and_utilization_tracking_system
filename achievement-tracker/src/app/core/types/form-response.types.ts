import type { GqlPage, PageInput } from './gql-page.types';
import type { Question } from '@core/types/form-template.types';

export type AnswerInput = {
  questionId: string;
  rowKey: string | null;
  value: string;
};

// ── Display-layer type ────────────────────────────────────────────────────────

export type Answer = {
  id: string;
  question: Question;
  rowKey: string;
  value: string;
};

export type FormResponse = {
  id: string;
  formTemplateId: string;
  formTemplateTitle: string;
  projectId: string;
  projectName: string;
  piPeriodId: string;
  piPeriodCode: string;
  stakeholderId: string;
  stakeholderName: string;
  stakeholderEmail: string;
  answers: Answer[];
  overallScore: number | null;
  createdAt: string | null;
};

// ── Gql-mirror layer ───────────────────────────────────────────────────────────

export type GqlAnswer = {
  id: string;
  question: Question;
  rowKey: string;
  value: string;
};

export type GqlFormResponse = {
  id: string;
  formTemplate: { id: string; title: string };
  project: { id: string; name: string };
  piPeriod: { id: string; code: string };
  stakeholder: { id: string; name: string; email: string };
  answers?: GqlAnswer[];
  overallScore: number | null;
  createdAt: string | null;
};

export type FormResponsePageInput = {
  projectId?: string;
  piPeriodId?: string;
  formTemplateId?: string;
  page?: PageInput;
};

// ── Query type ────────────────────────────────────────────────────────────────

export type GetFormResponsesResponse = {
  formResponses: GqlPage<GqlFormResponse>;
};

export type GetFormResponsesVars = {
  input: FormResponsePageInput;
};

export type GetFormResponseResponse = {
  formResponse: GqlFormResponse;
};

export type GetFormResponseVars = {
  id: string;
};
