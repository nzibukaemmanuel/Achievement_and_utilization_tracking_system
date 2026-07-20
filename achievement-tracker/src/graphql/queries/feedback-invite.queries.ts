import { gql } from 'apollo-angular';
import type { GetMyFeedbackInvitesResponse } from '@core/types/feedback-invite.types';

export const GET_MY_FEEDBACK_INVITES = gql<GetMyFeedbackInvitesResponse, undefined>`
  query GetMyFeedbackInvites {
    myFeedbackInvites {
      id
      project {
        id
        name
      }
      piPeriod {
        id
        code
      }
      formTemplate {
        id
        title
        questions {
          id
          type
          label
          helpText
          required
          position
          config
        }
      }
      status
      sentAt
    }
  }
`;
