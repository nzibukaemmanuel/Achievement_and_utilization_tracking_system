import type { Question } from '@core/types/form-template.types';
import type { AnswerInput } from '@core/types/form-response.types';

// ── Display-layer type ────────────────────────────────────────────────────────

export type FeedbackInviteStatus = 'PENDING' | 'SUBMITTED' | 'EXPIRED';

export type FeedbackInvite = {
  id: string;
  projectName: string;
  piPeriodCode: string;
  piPeriodStartDate: string;
  piPeriodEndDate: string;
  formTemplateId: string;
  formTemplateTitle: string;
  status: FeedbackInviteStatus;
  sentAt: string | null;
  questions: Question[];
};

// ── Gql-mirror layer ───────────────────────────────────────────────────────────

export type GqlFeedbackInvite = {
  id: string;
  project: { id: string; name: string };
  piPeriod: { id: string; code: string; startDate: string; endDate: string };
  formTemplate: { id: string; title: string; questions?: Question[] };
  status: FeedbackInviteStatus;
  sentAt: string | null;
};

// ── Query/mutation types ─────────────────────────────────────────────────────────

export type GetMyFeedbackInvitesResponse = {
  myFeedbackInvites: GqlFeedbackInvite[];
};

export type GetMyFeedbackInviteResponse = {
  myFeedbackInvite: GqlFeedbackInvite;
};

export type GetMyFeedbackInviteVars = {
  id: string;
};

export type SubmitFeedbackResponseVars = {
  input: { feedbackInviteId: string; answers: AnswerInput[] };
};

export type SubmitFeedbackResponseResponse = {
  submitFeedbackResponse: { id: string };
};

export type SendFeedbackSurveyVars = {
  input: { piPeriodId: string; formTemplateId: string };
};

export type SendFeedbackSurveyResponse = {
  sendFeedbackSurvey: { message: string };
};
