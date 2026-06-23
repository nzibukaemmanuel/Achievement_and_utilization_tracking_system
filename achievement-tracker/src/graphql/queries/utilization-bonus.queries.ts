import { gql } from 'apollo-angular';

export const UTILIZATION_BONUS_EXPORT = gql`
  query utilizationBonusExport($input: UtilizationBonusExportPageInput!) {
    utilizationBonusExport(input: $input) {
      content {
        employeeId
        fullName
        startDate
        endDate
        maxPercentOfSalary
        utilizationMonth1
        utilizationScore1
        utilizationCapAmount1
        utilizationMonth2
        utilizationScore2
        utilizationCapAmount2
        utilizationMonth3
        utilizationScore3
        utilizationCapAmount3
      }
      meta {
        currentPage
        totalPages
        isLast
      }
    }
  }
`;
