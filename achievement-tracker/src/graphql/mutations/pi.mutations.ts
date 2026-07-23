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
  ComputeProjectFeedbackScoresResponse,
  ComputeProjectFeedbackScoresVars,
  ComputeProjectFeedbackScoreResponse,
  ComputeProjectFeedbackScoreVars,
  SubmitBatchProjectMetricScoresResponse,
  SubmitBatchProjectMetricScoresVars,
  SubmitBatchProjectPiObjectiveScoresResponse,
  SubmitBatchProjectPiObjectiveScoresVars,
  FinalizePiPeriodResponse,
  FinalizePiPeriodVars,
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

export const SUBMIT_PROJECT_PI_OBJECTIVE_SCORES = gql<
  SubmitProjectPiObjectiveScoresResponse,
  SubmitProjectPiObjectiveScoresVars
>`
  mutation SubmitProjectPiObjectiveScores($input: SubmitProjectPiObjectivesInput!) {
    submitProjectPiObjectiveScores(input: $input) {
      id
      objective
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

export const FINALIZE_PROJECT_SCORES = gql<
  FinalizeProjectScoresResponse,
  FinalizeProjectScoresVars
>`
  mutation FinalizeProjectScores($projectId: ID!, $piPeriodId: ID!) {
    computeTargetAchievement(projectId: $projectId, piPeriodId: $piPeriodId) {
      id
      taScore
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
    computePiTargetAchievement(piPeriodId: $piPeriodId) {
      id
      taScore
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

export const COMPUTE_PROJECT_FEEDBACK_SCORES = gql<
  ComputeProjectFeedbackScoresResponse,
  ComputeProjectFeedbackScoresVars
>`
  mutation ComputeProjectFeedbackScores($piPeriodId: ID!) {
    computeProjectFeedbackScores(piPeriodId: $piPeriodId) {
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

export const COMPUTE_PROJECT_FEEDBACK_SCORE = gql<
  ComputeProjectFeedbackScoreResponse,
  ComputeProjectFeedbackScoreVars
>`
  mutation ComputeProjectFeedbackScore($projectId: ID!, $piPeriodId: ID!) {
    computeProjectFeedbackScore(projectId: $projectId, piPeriodId: $piPeriodId) {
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

export const SUBMIT_BATCH_PROJECT_METRIC_SCORES = gql<
  SubmitBatchProjectMetricScoresResponse,
  SubmitBatchProjectMetricScoresVars
>`
  mutation SubmitBatchProjectMetricScores(
    $periodId: ID!
    $inputs: [SubmitProjectScoresInput!]!
    $fileUploadMetadata: FileUploadMetadataInput
    $force: Boolean
  ) {
    submitBatchProjectMetricScores(
      periodId: $periodId
      inputs: $inputs
      fileUploadMetadata: $fileUploadMetadata
      force: $force
    ) {
      saved {
        id
        achievedScore
        project {
          id
          name
        }
        metric {
          id
          name
        }
        batchImportRecord {
          id
          fileName
          uploadedAt
        }
      }
      rowErrors {
        rowIndex
        projectId
        messages
      }
    }
  }
`;

export const SUBMIT_BATCH_PROJECT_PI_OBJECTIVE_SCORES = gql<
  SubmitBatchProjectPiObjectiveScoresResponse,
  SubmitBatchProjectPiObjectiveScoresVars
>`
  mutation SubmitBatchProjectPiObjectiveScores(
    $inputs: [SubmitProjectPiObjectivesInput!]!
    $fileUploadMetadata: FileUploadMetadataInput
    $force: Boolean
  ) {
    submitBatchProjectPiObjectiveScores(
      inputs: $inputs
      fileUploadMetadata: $fileUploadMetadata
      force: $force
    ) {
      saved {
        id
        project {
          id
          name
        }
        piPeriod {
          id
        }
        businessValue
        achievementScore
      }
      rowErrors {
        rowIndex
        projectId
        businessValue
        achievementScore
        messages
      }
    }
  }
`;

export const FINALIZE_PI_PERIOD = gql<FinalizePiPeriodResponse, FinalizePiPeriodVars>`
  mutation FinalizePiPeriod($id: ID!) {
    finalizePiPeriod(id: $id) {
      id
      code
      startDate
      endDate
      status
      createdAt
      updatedAt
    }
  }
`;
