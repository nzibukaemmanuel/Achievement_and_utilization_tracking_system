import { gql } from 'apollo-angular';
import type {
  OverrideBonusCapResponse,
  OverrideBonusCapVars,
  SetEmployeeMaxPercentResponse,
  SetEmployeeMaxPercentVars,
} from '@core/types/bonus-scores.types';

export const OVERRIDE_BONUS_CAP = gql<OverrideBonusCapResponse, OverrideBonusCapVars>`
  mutation OverrideBonusCap($input: OverrideBonusCapInput!) {
    overrideBonusCap(input: $input) {
      id
      employee {
        id
        fullName
      }
      periodMonth
      periodYear
      score
      amount
      maxBonus
      seniorityLevel
    }
  }
`;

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
