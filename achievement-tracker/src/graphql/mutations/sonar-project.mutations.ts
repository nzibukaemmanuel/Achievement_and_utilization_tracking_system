import { gql } from 'apollo-angular';
import type {
  LinkSonarProjectResponse,
  LinkSonarProjectVars,
  UnlinkSonarProjectResponse,
  UnlinkSonarProjectVars,
  TriggerSonarProjectSyncResponse,
} from '@core/types/sonar-project.types';

export const LINK_SONAR_PROJECT = gql<LinkSonarProjectResponse, LinkSonarProjectVars>`
  mutation LinkSonarProject($sonarProjectIds: [ID!]!, $projectId: ID!) {
    linkSonarProject(sonarProjectIds: $sonarProjectIds, projectId: $projectId) {
      id
      name
      sonarKey
      sonarUrl
      project {
        id
        name
      }
    }
  }
`;

export const UNLINK_SONAR_PROJECT = gql<UnlinkSonarProjectResponse, UnlinkSonarProjectVars>`
  mutation UnlinkSonarProject($sonarProjectId: ID!) {
    unlinkSonarProject(sonarProjectId: $sonarProjectId) {
      id
      name
      sonarKey
      project {
        id
        name
      }
    }
  }
`;

export const TRIGGER_SONAR_PROJECT_SYNC = gql<
  TriggerSonarProjectSyncResponse,
  Record<string, never>
>`
  mutation TriggerSonarProjectSync {
    triggerSonarProjectSync {
      message
    }
  }
`;
