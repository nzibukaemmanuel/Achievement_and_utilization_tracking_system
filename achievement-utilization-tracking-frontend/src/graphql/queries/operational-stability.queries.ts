import { gql } from 'apollo-angular';
import type {
  GetOperationalStabilityResponse,
  GetOperationalStabilityVars,
} from '@core/types/operational-stability.types';

/** One project's saved Operational Stability in a PI, including a value held for review. */
export const GET_OPERATIONAL_STABILITY = gql<
  GetOperationalStabilityResponse,
  GetOperationalStabilityVars
>`
  query OperationalStability($projectId: ID!, $piPeriodId: ID!) {
    operationalStability(projectId: $projectId, piPeriodId: $piPeriodId) {
      id
      project {
        id
        name
      }
      stabilityValue
      syncStatus
      errorMessage
      lastSyncedAt
      lastAttemptAt
      heldValue
      heldAt
    }
  }
`;
