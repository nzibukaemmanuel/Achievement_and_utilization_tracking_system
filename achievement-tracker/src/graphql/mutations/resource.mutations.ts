import { gql } from 'apollo-angular';
import type {
  UpdateProjectBonusEligibilityResponse,
  UpdateProjectBonusEligibilityVars,
  SyncClockItEntriesResponse,
  SyncClockItEntriesVars,
  SyncResourcesResponse,
} from '@core/types/resource.types';

export const UPDATE_PROJECT_BONUS_ELIGIBILITY = gql<
  UpdateProjectBonusEligibilityResponse,
  UpdateProjectBonusEligibilityVars
>`
  mutation UpdateProjectBonusEligibility($id: ID!, $bonusEligibility: BonusEligibility!) {
    updateProjectBonusEligibility(id: $id, bonusEligibility: $bonusEligibility) {
      id
      bonusEligibility
    }
  }
`;

export const SYNC_CLOCK_IT_ENTRIES = gql<SyncClockItEntriesResponse, SyncClockItEntriesVars>`
  mutation SyncClockItEntries($piPeriodId: ID!) {
    syncClockitEntries(piPeriodId: $piPeriodId) {
      message
    }
  }
`;

export const SYNC_RESOURCES = gql<SyncResourcesResponse, Record<string, never>>`
  mutation SyncResources {
    syncResources {
      employeesSynced
      projectsSynced
      assignmentsSynced
      errors
    }
  }
`;
