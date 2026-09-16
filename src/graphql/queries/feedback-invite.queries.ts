import { gql } from 'apollo-angular';
import type {
  GetMyFeedbackInviteResponse,
  GetMyFeedbackInviteVars,
  GetMyFeedbackInvitesResponse,
} from '@core/types/feedback-invite.types';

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
        startDate
        endDate
      }
      formTemplate {
        id
        title
      }
      status
      sentAt
    }
  }
`;

export const GET_MY_FEEDBACK_INVITE = gql<GetMyFeedbackInviteResponse, GetMyFeedbackInviteVars>`
  query GetMyFeedbackInvite($id: ID!) {
    myFeedbackInvite(id: $id) {
      id
      project {
        id
        name
      }
      piPeriod {
        id
        code
        startDate
        endDate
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
          isSatisfactionQuestion
        }
      }
      status
      sentAt
    }
  }
`;
