import { gql } from 'apollo-angular';
import type { ListPiPeriodsResponse, ListPiPeriodsVars } from '@core/types/pi.types';

export const LIST_PI_PERIODS = gql<ListPiPeriodsResponse, ListPiPeriodsVars>`
  query ListPiPeriods($input: PiPageInput) {
    piPeriods(input: $input) {
      content {
        id
        code
        startDate
        endDate
        status
      }
      meta {
        currentPage
        pageSize
        totalElements
        totalPages
      }
    }
  }
`;
