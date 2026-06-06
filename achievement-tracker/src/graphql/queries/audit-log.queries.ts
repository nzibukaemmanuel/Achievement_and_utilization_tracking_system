import { gql } from 'apollo-angular';
import type {
  GetAuditLogsResponse,
  GetAuditLogsVars,
  GetAuditLogByEntityResponse,
  GetAuditLogByEntityVars,
} from '@core/types/audit-log.types';

export const GET_AUDIT_LOGS = gql<GetAuditLogsResponse, GetAuditLogsVars>`
  query GetAuditLogs($input: PageInput!) {
    auditLogs(input: $input) {
      content {
        id
        actor {
          id
          fullName
          email
        }
        entityType
        entityId
        action
        beforeState
        afterState
        stateDiff
        performedAt
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;

export const GET_AUDIT_LOG_BY_ENTITY = gql<GetAuditLogByEntityResponse, GetAuditLogByEntityVars>`
  query GetAuditLogByEntity($entityType: String!, $entityId: ID, $input: PageInput!) {
    auditLog(entityType: $entityType, entityId: $entityId, input: $input) {
      content {
        id
        actor {
          id
          fullName
          email
        }
        entityType
        entityId
        action
        beforeState
        afterState
        stateDiff
        performedAt
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;
