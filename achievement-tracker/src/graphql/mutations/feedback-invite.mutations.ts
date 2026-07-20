import { gql } from 'apollo-angular';
import type {
  SubmitFeedbackResponseResponse,
  SubmitFeedbackResponseVars,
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
