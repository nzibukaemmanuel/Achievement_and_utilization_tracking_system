import { gql } from 'apollo-angular';
import type {
  SubmitFeedbackResponseResponse,
  SubmitFeedbackResponseVars,
  SendFeedbackSurveyResponse,
  SendFeedbackSurveyVars,
} from '@core/types/feedback-invite.types';

export const SUBMIT_FEEDBACK_RESPONSE = gql<
  SubmitFeedbackResponseResponse,
  SubmitFeedbackResponseVars
>`
  mutation SubmitFeedbackResponse($input: SubmitFeedbackResponseInput!) {
    submitFeedbackResponse(input: $input) {
      id
    }
  }
`;

export const SEND_FEEDBACK_SURVEY = gql<SendFeedbackSurveyResponse, SendFeedbackSurveyVars>`
  mutation SendFeedbackSurvey($input: SendFeedbackSurveyInput!) {
    sendFeedbackSurvey(input: $input) {
      message
    }
  }
`;
