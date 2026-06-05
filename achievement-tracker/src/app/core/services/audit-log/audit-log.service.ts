import { inject, Injectable, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import { PageMeta } from '@core/types/gql-page.types';
import type {
  AuditAction,
  AuditEntityType,
  AuditLogEntry,
  EnrichedAuditEntry,
  GetAuditLogByEntityResponse,
  GetAuditLogByEntityVars,
  GetAuditLogsResponse,
  GetAuditLogsVars,
  ParsedAuditLogEntry,
} from '@core/types/audit-log.types';
import { ACTION_BADGE_STYLES, ACTION_LABELS, ENTITY_TYPE_LABELS } from '@core/data/audit-log.data';
import { GET_AUDIT_LOG_BY_ENTITY, GET_AUDIT_LOGS } from '@graphql/queries/audit-log.queries';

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

  public matchesFilters(
    entry: ParsedAuditLogEntry,
    search: string,
    action: AuditAction | '',
    entityType: AuditEntityType | '',
    from: Date | null,
    to: Date | null,
  ): boolean {
    if (search) {
      const name = entry.actor?.fullName?.toLowerCase() ?? '';
      const email = entry.actor?.email?.toLowerCase() ?? '';
      if (!name.includes(search) && !email.includes(search)) return false;
    }
    if (action && entry.action !== action) return false;
    if (entityType && entry.entityType !== entityType) return false;
    return this.matchesDateRange(entry.performedAt, from, to);
  }

  public matchesDateRange(performedAtIso: string, from: Date | null, to: Date | null): boolean {
    if (!from && !to) return true;
    const performedAt = new Date(performedAtIso);
    if (from && performedAt < from) return false;
    if (to) {
      const toEndOfDay = new Date(to.getFullYear(), to.getMonth(), to.getDate(), 23, 59, 59, 999);
      if (performedAt > toEndOfDay) return false;
    }
    return true;
  }

  public enrich(entry: ParsedAuditLogEntry): EnrichedAuditEntry {
    const diffFields = entry.stateDiff
      ? Object.entries(entry.stateDiff).map(([key, field]) => ({
          key,
          before: this.formatAuditValue(field.before),
          after: this.formatAuditValue(field.after),
        }))
      : [];

    const count = diffFields.length;
    const pluralSuffix = count === 1 ? '' : 's';
    const diffLabel =
      count === 0
        ? 'No field changes recorded for this event.'
        : `${count} field${pluralSuffix} changed`;

    return {
      ...entry,
      badgeClass:
        ACTION_BADGE_STYLES[entry.action] ??
        'rounded-md text-sm bg-brandGray-50 border-brandGray-100 text-brandGray-800',
      actionLabel: ACTION_LABELS[entry.action] ?? entry.action,
      entityTypeLabel: ENTITY_TYPE_LABELS[entry.entityType] ?? entry.entityType,
      initials: this.toInitials(entry.actor?.fullName),
      actorName: entry.actor?.fullName ?? '—',
      actorEmail: entry.actor?.email ?? '',
      formattedDate: this.formatAuditDate(entry.performedAt),
      diffFields,
      hasDiff: count > 0,
      diffLabel,
    };
  }

  public toInitials(fullName: string | null | undefined): string {
    if (!fullName) return '?';
    return fullName
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  public formatAuditValue(v: unknown): string {
    if (v === null || v === undefined) return '—';
    if (Array.isArray(v)) return v.length === 0 ? '[ ]' : `[${(v as unknown[]).join(', ')}]`;
    if (typeof v === 'object') return JSON.stringify(v);
    return `${v as string | number | boolean | bigint}`;
  }

  public formatAuditDate(isoDate: string): string {
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(isoDate));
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
