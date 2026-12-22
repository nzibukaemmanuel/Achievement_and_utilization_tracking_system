import { gql } from 'apollo-angular';
import type {
  SyncOperationalStabilityResponse,
  SyncProjectOperationalStabilityResponse,
} from '@core/types/operational-stability.types';

const SYNC_RESULT_FIELDS = `
  id
  project {
    id
    name
  }
  syncStatus
  stabilityValue
  errorMessage
`;

/** Syncs every project of the PI and writes each one's Operation Stability score. */
export const SYNC_OPERATIONAL_STABILITY = gql<
  SyncOperationalStabilityResponse,
  { piPeriodId: string }
>`
  mutation SyncOperationalStability($piPeriodId: ID!) {
    syncOperationalStability(piPeriodId: $piPeriodId) {
      ${SYNC_RESULT_FIELDS}
    }
  }
`;

/** Syncs one project of the PI and writes its Operation Stability score. */
export const SYNC_PROJECT_OPERATIONAL_STABILITY = gql<
  SyncProjectOperationalStabilityResponse,
  { projectId: string; piPeriodId: string }
>`
  mutation SyncProjectOperationalStability($projectId: ID!, $piPeriodId: ID!) {
    syncProjectOperationalStability(projectId: $projectId, piPeriodId: $piPeriodId) {
      ${SYNC_RESULT_FIELDS}
    }
  }
`;
