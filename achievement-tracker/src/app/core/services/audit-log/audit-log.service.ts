import { inject, Injectable, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import { PageMeta } from '@core/types/gql-page.types';
import type {
  AuditEntityType,
  AuditLogEntry,
  GetAuditLogByEntityResponse,
  GetAuditLogByEntityVars,
  GetAuditLogsResponse,
  GetAuditLogsVars,
  ParsedAuditLogEntry,
} from '@core/types/audit-log.types';
import { GET_AUDIT_LOG_BY_ENTITY, GET_AUDIT_LOGS } from '@graphql/audit-log/audit-log.queries';

@Injectable({ providedIn: 'root' })
export class AuditLogService {
  private readonly _entries = signal<ParsedAuditLogEntry[]>([]);
  private readonly _loading = signal(false);
  private readonly _meta = signal<PageMeta | null>(null);
  private readonly _lastResourceSyncDate = signal<string | null>(null);
  private readonly _lastClockItSyncDate = signal<string | null>(null);

  private readonly apollo = inject(Apollo);
  private readonly toast = inject(ToastService);

  public readonly entries = this._entries.asReadonly();
  public readonly loading = this._loading.asReadonly();
  public readonly meta = this._meta.asReadonly();
  public readonly lastResourceSyncDate = this._lastResourceSyncDate.asReadonly();
  public readonly lastClockItSyncDate = this._lastClockItSyncDate.asReadonly();

  public async loadAuditLogs(page = 0, pageSize = 20): Promise<void> {
    this._loading.set(true);
    try {
      const { data } = await firstValueFrom(
        this.apollo.query<GetAuditLogsResponse, GetAuditLogsVars>({
          query: GET_AUDIT_LOGS,
          variables: { input: { page, pageSize, sortBy: 'performedAt', sortDirection: 'DESC' } },
          fetchPolicy: 'network-only',
        }),
      );
      if (!data) return;
      this._entries.set(data.auditLogs.content.map(this.parseEntry));
      this._meta.set(data.auditLogs.meta);
    } catch {
      this.toast.error('Failed to load audit logs.');
    } finally {
      this._loading.set(false);
    }
  }

  public async loadByEntityType(
    entityType: AuditEntityType,
    entityId?: string,
    page = 0,
    pageSize = 20,
  ): Promise<void> {
    this._loading.set(true);
    try {
      const { data } = await firstValueFrom(
        this.apollo.query<GetAuditLogByEntityResponse, GetAuditLogByEntityVars>({
          query: GET_AUDIT_LOG_BY_ENTITY,
          variables: {
            entityType,
            entityId: entityId ?? null,
            input: { page, pageSize, sortBy: 'performedAt', sortDirection: 'DESC' },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (!data) return;
      this._entries.set(data.auditLog.content.map(this.parseEntry));
      this._meta.set(data.auditLog.meta);
    } catch {
      this.toast.error('Failed to load audit log entries.');
    } finally {
      this._loading.set(false);
    }
  }

  public async loadSyncDates(): Promise<void> {
    const [resourceResult, clockItResult] = await Promise.allSettled([
      firstValueFrom(
        this.apollo.query<GetAuditLogByEntityResponse, GetAuditLogByEntityVars>({
          query: GET_AUDIT_LOG_BY_ENTITY,
          variables: {
            entityType: 'RESOURCE_SYNC',
            input: { page: 0, pageSize: 1, sortBy: 'performedAt', sortDirection: 'DESC' },
          },
          fetchPolicy: 'network-only',
        }),
      ),
      firstValueFrom(
        this.apollo.query<GetAuditLogByEntityResponse, GetAuditLogByEntityVars>({
          query: GET_AUDIT_LOG_BY_ENTITY,
          variables: {
            entityType: 'CLOCKIT_SYNC',
            input: { page: 0, pageSize: 1, sortBy: 'performedAt', sortDirection: 'DESC' },
          },
          fetchPolicy: 'network-only',
        }),
      ),
    ]);

    if (resourceResult.status === 'fulfilled') {
      const date = resourceResult.value.data?.auditLog?.content[0]?.performedAt ?? null;
      this._lastResourceSyncDate.set(date ? this.formatDate(date) : null);
    }

    if (clockItResult.status === 'fulfilled') {
      const date = clockItResult.value.data?.auditLog?.content[0]?.performedAt ?? null;
      this._lastClockItSyncDate.set(date ? this.formatDate(date) : null);
    }
  }

  private formatDate(isoDate: string): string {
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(isoDate));
  }

  private readonly parseEntry = (entry: AuditLogEntry): ParsedAuditLogEntry => ({
    ...entry,
    beforeState: entry.beforeState ? JSON.parse(entry.beforeState) : null,
    afterState: entry.afterState ? JSON.parse(entry.afterState) : null,
    stateDiff: entry.stateDiff ? JSON.parse(entry.stateDiff) : null,
  });
}
