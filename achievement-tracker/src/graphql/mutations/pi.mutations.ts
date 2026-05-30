import { gql } from 'apollo-angular';
import {
  CreatePiPeriodResponse,
  CreatePiPeriodVars,
  UpdatePiPeriodResponse,
  UpdatePiPeriodVars,
  DeletePiPeriodResponse,
  DeletePiPeriodVars,
  UnassignProjectsFromPiPeriodResponse,
  UnassignProjectsFromPiPeriodVars,
  AssignProjectsToPiPeriodResponse,
  AssignProjectsToPiPeriodVars,
  AddPiObjectiveScoreResponse,
  AddPiObjectiveScoreVars,
  SubmitProjectMetricScoresResponse,
  SubmitProjectMetricScoresVars,
  SubmitProjectPiObjectiveScoresResponse,
  SubmitProjectPiObjectiveScoresVars,
  DeletePiObjectiveScoreResponse,
  DeletePiObjectiveScoreVars,
  FinalizeProjectScoresResponse,
  FinalizeProjectScoresVars,
  FinalizeAllProjectScoresResponse,
  FinalizeAllProjectScoresVars,
} from '@core/types/pi.types';

export const CREATE_PI_PERIOD = gql<CreatePiPeriodResponse, CreatePiPeriodVars>`
  mutation CreateNewPiPeriod($input: CreatePiPeriodInput) {
    createNewPiPeriod(input: $input) {
      id
      code
      startDate
      endDate
      status
    }
  }
`;

export const UPDATE_PI_PERIOD = gql<UpdatePiPeriodResponse, UpdatePiPeriodVars>`
  mutation UpdatePiPeriod($id: Int, $input: UpdatePiPeriodInput) {
    updatePiPeriod(id: $id, input: $input) {
      id
      code
      startDate
      endDate
      status
    }
  }
`;

export const DELETE_PI_PERIOD = gql<DeletePiPeriodResponse, DeletePiPeriodVars>`
  mutation DeletePiPeriod($id: Int) {
    deletePiPeriod(id: $id) {
      message
    }
  }
`;

export const UNASSIGN_PROJECTS_FROM_PI_PERIOD = gql<
  UnassignProjectsFromPiPeriodResponse,
  UnassignProjectsFromPiPeriodVars
>`
  mutation UnassignProjectsFromPiPeriod($piPeriodId: ID!, $projectIds: [ID!]!) {
    unassignProjectsFromPiPeriod(input: { piPeriodId: $piPeriodId, projectIds: $projectIds }) {
      id
      code
    }
  }
`;

export const ASSIGN_PROJECTS_TO_PI_PERIOD = gql<
  AssignProjectsToPiPeriodResponse,
  AssignProjectsToPiPeriodVars
>`
  mutation AssignProjectsToPiPeriod($piPeriodId: ID!, $projectIds: [ID!]!) {
    assignProjectsToPiPeriod(input: { piPeriodId: $piPeriodId, projectIds: $projectIds }) {
      id
      code
    }
  }
`;

export const ADD_PI_OBJECTIVE_SCORE = gql<AddPiObjectiveScoreResponse, AddPiObjectiveScoreVars>`
  mutation AddPiObjectiveScore($projectId: ID!, $businessValue: Float!, $achievementScore: Float!) {
    addPiObjectiveScore(
      projectId: $projectId
      input: { businessValue: $businessValue, achievementScore: $achievementScore }
    ) {
      id
      businessValue
      achievementScore
      project {
        id
      }
    }
  }
`;

export const SUBMIT_PROJECT_PI_OBJECTIVE_SCORES = gql<
  SubmitProjectPiObjectiveScoresResponse,
  SubmitProjectPiObjectiveScoresVars
>`
  mutation SubmitProjectPiObjectiveScores($input: SubmitProjectPiObjectivesInput!) {
    submitProjectPiObjectiveScores(input: $input) {
      id
      businessValue
      achievementScore
      project {
        id
        name
      }
      piPeriod {
        id
      }
      createdAt
      updatedAt
    }
  }
`;

export const DELETE_PI_OBJECTIVE_SCORE = gql<
  DeletePiObjectiveScoreResponse,
  DeletePiObjectiveScoreVars
>`
  mutation DeletePiObjectiveScore($id: ID!) {
    deletePiObjectiveScore(id: $id) {
      message
    }
  }
`;

export const FINALIZE_PROJECT_SCORES = gql<FinalizeProjectScoresResponse, FinalizeProjectScoresVars>`
  mutation FinalizeProjectScores($projectId: ID!, $piPeriodId: ID!) {
    finalizeProjectScores(projectId: $projectId, piPeriodId: $piPeriodId) {
      id
      taScore
      isFinalized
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

export const FINALIZE_ALL_PROJECT_SCORES = gql<
  FinalizeAllProjectScoresResponse,
  FinalizeAllProjectScoresVars
>`
  mutation FinalizeAllProjectScores($piPeriodId: ID!) {
    finalizeAllProjectScores(piPeriodId: $piPeriodId) {
      id
      taScore
      isFinalized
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

export const SUBMIT_PROJECT_METRIC_SCORES = gql<
  SubmitProjectMetricScoresResponse,
  SubmitProjectMetricScoresVars
>`
  mutation SubmitProjectMetricScores($periodId: ID!, $input: SubmitProjectScoresInput!) {
    submitProjectMetricScores(periodId: $periodId, input: $input) {
      id
      achievedScore
      submittedAt
      metric {
        id
        name
      }
      project {
        id
        name
      }
      piPeriod {
        id
      }
    }
  }
`;
