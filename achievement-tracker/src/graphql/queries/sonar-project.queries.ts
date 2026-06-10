import { gql } from 'apollo-angular';
import type {
  GetSonarProjectsResponse,
  SonarProjectPageInput,
} from '@core/types/sonar-project.types';

export const GET_SONAR_PROJECTS = gql<GetSonarProjectsResponse, SonarProjectPageInput>`
  query GetSonarProjects($input: SonarProjectPageInput!) {
    sonarProjects(input: $input) {
      content {
        id
        sonarKey
        name
        sonarUrl
        qualifier
        visibility
        lastSyncedAt
        project {
          id
          name
        }
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;
