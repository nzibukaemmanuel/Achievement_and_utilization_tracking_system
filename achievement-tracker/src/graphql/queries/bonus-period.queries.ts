import { gql } from 'apollo-angular';
import type {
  GetBonusPeriodResponse,
  GetBonusPeriodVars,
  ListBonusPeriodsResponse,
  ListBonusPeriodsVars,
} from '@core/types/bonus-period.types';

export const LIST_BONUS_PERIODS = gql<ListBonusPeriodsResponse, ListBonusPeriodsVars>`
  query BonusPeriods($input: BonusPeriodPageInput!) {
    bonusPeriods(input: $input) {
      content {
        id
        code
        startDate
        endDate
        status
        createdAt
        updatedAt
      }
      meta {
        currentPage
        totalElements
        totalPages
      }
    }
  }
`;

export const GET_BONUS_PERIOD = gql<GetBonusPeriodResponse, GetBonusPeriodVars>`
  query BonusPeriod($id: ID!) {
    bonusPeriod(id: $id) {
      id
      code
      startDate
      endDate
      status
      piPeriod {
        id
        code
        startDate
        endDate
        status
      }
      clientProjects {
        id
        name
        type
        bonusEligibility
      }
      createdBy {
        id
        fullName
        email
      }
      createdAt
      updatedAt
    }
  }
`;
