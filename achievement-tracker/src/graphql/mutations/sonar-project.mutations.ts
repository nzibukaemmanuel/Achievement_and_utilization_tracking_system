import { gql } from 'apollo-angular';
import type {
  LinkSonarProjectResponse,
  LinkSonarProjectVars,
  UnlinkSonarProjectResponse,
  UnlinkSonarProjectVars,
  TriggerSonarProjectSyncResponse,
} from '@core/types/sonar-project.types';

export const LINK_SONAR_PROJECT = gql<LinkSonarProjectResponse, LinkSonarProjectVars>`
  mutation LinkSonarProject($sonarProjectId: ID!, $projectId: ID!) {
    linkSonarProject(sonarProjectId: $sonarProjectId, projectId: $projectId) {
      id
      sonarKey
      name
      visibility
      lastSyncedAt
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
      sonarKey
      name
      visibility
      lastSyncedAt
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
