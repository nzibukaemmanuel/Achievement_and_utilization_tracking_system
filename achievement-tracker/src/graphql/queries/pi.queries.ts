import { gql } from 'apollo-angular';
import type {
  ListPiPeriodsResponse,
  ListPiPeriodsVars,
  GetPiPeriodResponse,
  GetPiPeriodVars,
  GetProjectScoresWithTargetAchievementResponse,
  GetProjectScoresWithTargetAchievementVars,
  GetProjectPiObjectivesResponse,
  GetProjectPiObjectivesVars,
  GetPiTargetAchievementExportDataResponse,
  GetPiTargetAchievementExportDataVars,
  GetJustEndedPiResponse,
  GetProjectFeedbackScoresResponse,
  GetProjectFeedbackScoresVars,
} from '@core/types/pi.types';

export const LIST_PI_PERIODS = gql<ListPiPeriodsResponse, ListPiPeriodsVars>`
  query ListPiPeriods($input: PiPageInput!) {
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

export const GET_JUST_ENDED_PI = gql<GetJustEndedPiResponse, Record<string, never>>`
  query GetJustEndedPi {
    justEndedPi {
      id
      code
      startDate
      endDate
      status
    }
  }
`;

export const GET_PI_PERIOD = gql<GetPiPeriodResponse, GetPiPeriodVars>`
  query GetPiPeriod($id: ID!) {
    piPeriod(id: $id) {
      id
      code
      startDate
      endDate
      status
      createdAt
      totalProjects
      createdBy {
        id
        fullName
        email
      }
      scoringFramework {
        id
        name
        totalWeight
        metricConfigurations {
          id
          weight
          metric {
            id
            name
            isActive
          }
        }
      }
    }
  }
`;

export const GET_PROJECT_PI_OBJECTIVES = gql<
  GetProjectPiObjectivesResponse,
  GetProjectPiObjectivesVars
>`
  query GetProjectPiObjectives($input: PIObjectivesPageInput!) {
    projectPiObjectives(input: $input) {
      content {
        id
        objective
        businessValue
        achievementScore
        project {
          id
          name
        }
        createdAt
        updatedAt
      }
      meta {
        totalElements
        currentPage
        totalPages
        isLast
      }
    }
  }
`;

export const GET_PROJECT_SCORES_WITH_TARGET_ACHIEVEMENT = gql<
  GetProjectScoresWithTargetAchievementResponse,
  GetProjectScoresWithTargetAchievementVars
>`
  query GetProjectScoresWithTargetAchievement($piPeriodId: ID!) {
    getProjectScoresWithTargetAchievement(piPeriodId: $piPeriodId) {
      piPeriod {
        id
        code
      }
      metricColumns
      projectScores {
        project {
          id
          name
          status
        }
        metricScores {
          metricId
          achievedScore
        }
        targetAchievement
      }
    }
  }
`;

export const GET_PROJECT_FEEDBACK_SCORES = gql<
  GetProjectFeedbackScoresResponse,
  GetProjectFeedbackScoresVars
>`
  query GetProjectFeedbackScores($piPeriodId: ID!) {
    projectFeedbackScores(piPeriodId: $piPeriodId) {
      id
      score
      computedAt
      project {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_PI_TARGET_ACHIEVEMENT_EXPORT_DATA = gql<
  GetPiTargetAchievementExportDataResponse,
  GetPiTargetAchievementExportDataVars
>`
  query GetPiTargetAchievementExportData($piPeriodId: ID!) {
    getPiTargetAchievementExportData(piPeriodId: $piPeriodId) {
      piPeriod {
        code
      }
      projectAchievements {
        targetAchievementScore
        project {
          name
        }
        metricScores {
          metricName
          achievedScore
        }
        calculationDate
      }
      metrics {
        name
        weight
      }
      scoringFramework {
        name
      }
      generatedBy
      generatedAt
    }
  }
`;
