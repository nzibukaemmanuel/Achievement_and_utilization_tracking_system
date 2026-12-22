import { gql } from 'apollo-angular';
import type { SyncArmServicesResponse } from '@core/types/arm-service.types';

export const SYNC_ARM_SERVICES = gql<SyncArmServicesResponse, Record<string, never>>`
  mutation SyncArmServices {
    syncArmServices {
      message
    }
  }
`;
