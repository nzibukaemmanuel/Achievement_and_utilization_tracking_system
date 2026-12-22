import { gql } from 'apollo-angular';
import type { ArmServicePageVars, GetArmServicesResponse } from '@core/types/arm-service.types';

export const GET_ARM_SERVICES = gql<GetArmServicesResponse, ArmServicePageVars>`
  query GetArmServices($input: ArmServicePageInput) {
    armServices(input: $input) {
      content {
        id
        serviceName
        project {
          id
          name
        }
        lastSyncedAt
        dashboardUrl
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;
