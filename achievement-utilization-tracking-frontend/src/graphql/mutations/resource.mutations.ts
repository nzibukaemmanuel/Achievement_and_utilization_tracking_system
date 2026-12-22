import { gql } from 'apollo-angular';
import type {
  SyncClockItEntriesResponse,
  SyncClockItEntriesVars,
  SyncResourcesResponse,
} from '@core/types/resource.types';

/**
 * Clock-IT sync. from and to are "yyyy-MM-dd" strings and are sent together; with neither, the
 * backend syncs its default range.
 */
export const SYNC_CLOCK_IT_ENTRIES = gql<SyncClockItEntriesResponse, SyncClockItEntriesVars>`
  mutation SyncClockItEntries($from: String, $to: String) {
    syncClockitEntries(from: $from, to: $to) {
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
