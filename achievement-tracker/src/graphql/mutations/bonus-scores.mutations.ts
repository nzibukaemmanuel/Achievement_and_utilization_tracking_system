import { gql } from 'apollo-angular';
import type {
  SetEmployeeMaxPercentResponse,
  SetEmployeeMaxPercentVars,
} from '@core/types/bonus-scores.types';

export const SET_EMPLOYEE_MAX_PERCENT_OF_SALARY = gql<
  SetEmployeeMaxPercentResponse,
  SetEmployeeMaxPercentVars
>`
  mutation SetEmployeeMaxPercentOfSalary($input: SetEmployeeMaxPercentInput!) {
    setEmployeeMaxPercentOfSalary(input: $input) {
      id
      employee {
        id
        fullName
      }
      score
      amount
      maxBonus
      maxPercentOfSalary
    }
  }
`;
