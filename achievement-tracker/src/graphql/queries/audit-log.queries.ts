import { gql } from 'apollo-angular';
import type {
  GetAuditLogsResponse,
  GetAuditLogsVars,
  GetAuditLogByEntityResponse,
  GetAuditLogByEntityVars,
  GetLastSyncResponse,
  GetLastSyncVars,
} from '@core/types/audit-log.types';

export const GET_AUDIT_LOGS = gql<GetAuditLogsResponse, GetAuditLogsVars>`
  query GetAuditLogs($input: AuditLogPageInput!) {
    auditLogs(input: $input) {
      content {
        id
        actor {
          id
          fullName
          email
          role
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

export const GET_LAST_SYNC = gql<GetLastSyncResponse, GetLastSyncVars>`
  query LastSync($entityType: SyncEntityType!) {
    lastSync(entityType: $entityType) {
      id
      performedAt
      afterState
      stateDiff
      actor {
        id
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
          role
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
