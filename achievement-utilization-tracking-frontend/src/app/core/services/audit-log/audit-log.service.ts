import { inject, Injectable, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { PageMeta } from '@core/types/gql-page.types';
import type {
  AuditEntityType,
  AuditLogEntry,
  AuditLogPageInput,
  ClockItSyncAfterState,
  DiffField,
  EnrichedAuditEntry,
  GetAuditLogsResponse,
  GetAuditLogsVars,
  GetLastSyncResponse,
  GetLastSyncVars,
  ParsedAuditLogEntry,
  ResourceSyncAfterState,
  SonarSyncAfterState,
  SyncState,
} from '@core/types/audit-log.types';
import {
  ACTION_BADGE_STYLES,
  ACTION_LABELS,
  DIFF_VALUE_LONG_CHAR_THRESHOLD,
  ENTITY_TYPE_LABELS,
} from '@core/data/audit-log.data';
import { formatRoleLabel } from '@core/data/role-management.data';
import {
  formatDateLong,
  formatDateShort,
  formatJavaDateArray,
  isJavaDateArray,
} from '@helpers/date.utils';
import { camelToTitle, toInitials, toTitleCase } from '@helpers/string.utils';
import { GET_AUDIT_LOGS, GET_LAST_SYNC } from '@graphql/queries/audit-log.queries';

/** The counts a Clock-IT sync records in its after-state, in the order they are shown. */
const CLOCKIT_COUNT_KEYS = ['received', 'saved', 'unmatched'] as const;

@Injectable({ providedIn: 'root' })
export class AuditLogService {
  private readonly _entries = signal<ParsedAuditLogEntry[]>([]);
  private readonly _loading = signal(false);
  private readonly _meta = signal<PageMeta | null>(null);
  private readonly _syncState = signal<SyncState>({
    lastResourceSyncDate: null,
    lastClockItSyncDate: null,
    lastSonarSyncDate: null,
    resourceSyncSummary: null,
    clockItSyncSummary: null,
    sonarSyncSummary: null,
  });

  private _lastInput: AuditLogPageInput | null = null;

  private readonly _apollo = inject(Apollo);

  public readonly entries = this._entries.asReadonly();
  public readonly loading = this._loading.asReadonly();
  public readonly meta = this._meta.asReadonly();
  public readonly syncState = this._syncState.asReadonly();

  public async refresh(): Promise<void> {
    if (this._lastInput) await this.loadAuditLogs(this._lastInput, { force: true });
  }

  public async loadAuditLogs(
    input: AuditLogPageInput,
    options: { force?: boolean } = {},
  ): Promise<void> {
    if (!options.force && this._lastInput && this._inputsEqual(this._lastInput, input)) return;
    this._lastInput = input;
    this._loading.set(true);
    try {
      const { data } = await firstValueFrom(
        this._apollo.query<GetAuditLogsResponse, GetAuditLogsVars>({
          query: GET_AUDIT_LOGS,
          variables: { input },
          fetchPolicy: 'network-only',
        }),
      );
      if (!data) return;
      this._entries.set(data.auditLogs.content.map(this.parseEntry));
      this._meta.set(data.auditLogs.meta);
    } finally {
      this._loading.set(false);
    }
  }

  /** Loads one page of the audit log for a single entity type, newest first. */
  public async loadByEntityType(
    entityType: AuditEntityType,
    page = 0,
    pageSize = 20,
  ): Promise<void> {
    await this.loadAuditLogs(
      { entityType, page: { page, pageSize, sortBy: 'performedAt', sortDirection: 'DESC' } },
      { force: true },
    );
  }

  public async loadSyncDates(): Promise<void> {
    const query = (entityType: GetLastSyncVars['entityType']) =>
      firstValueFrom(
        this._apollo.query<GetLastSyncResponse, GetLastSyncVars>({
          query: GET_LAST_SYNC,
          variables: { entityType },
          fetchPolicy: 'network-only',
        }),
      );

    const [resourceResult, clockItResult, sonarResult] = await Promise.allSettled([
      query('RESOURCE_SYNC'),
      query('CLOCKIT_SYNC'),
      query('SONAR_SYNC'),
    ]);

    const resource =
      resourceResult.status === 'fulfilled' ? (resourceResult.value.data?.lastSync ?? null) : null;
    const clockIt =
      clockItResult.status === 'fulfilled' ? (clockItResult.value.data?.lastSync ?? null) : null;
    const sonar =
      sonarResult.status === 'fulfilled' ? (sonarResult.value.data?.lastSync ?? null) : null;

    this._syncState.set({
      lastResourceSyncDate: resource ? formatDateShort(resource.performedAt) : null,
      resourceSyncSummary: resource?.afterState
        ? (JSON.parse(resource.afterState) as ResourceSyncAfterState)
        : null,
      lastClockItSyncDate: clockIt ? formatDateShort(clockIt.performedAt) : null,
      clockItSyncSummary: clockIt?.afterState
        ? (JSON.parse(clockIt.afterState) as ClockItSyncAfterState)
        : null,
      lastSonarSyncDate: sonar ? formatDateShort(sonar.performedAt) : null,
      sonarSyncSummary: sonar?.afterState
        ? (JSON.parse(sonar.afterState) as SonarSyncAfterState)
        : null,
    });
  }

  public enrich(entry: ParsedAuditLogEntry): EnrichedAuditEntry {
    const diffFields = [
      ...(entry.stateDiff
        ? Object.entries(entry.stateDiff).map(([key, field]) =>
            this.toDiffField(key, field.before, field.after),
          )
        : []),
      ...this.clockItCountFields(entry),
    ];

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
      entityTypeLabel: ENTITY_TYPE_LABELS[entry.entityType] ?? toTitleCase(entry.entityType),
      initials: toInitials(entry.actor?.fullName),
      actorName: entry.actor?.fullName ?? 'System',
      actorEmail: entry.actor?.email ?? '',
      actorRoleLabel: entry.actor?.role ? formatRoleLabel(entry.actor.role) : 'System',
      formattedDate: formatDateLong(entry.performedAt),
      diffFields,
      hasDiff: count > 0,
      diffLabel,
    };
  }

  private toDiffField(key: string, beforeValue: unknown, afterValue: unknown): DiffField {
    const before = this.formatAuditValue(beforeValue);
    const after = this.formatAuditValue(afterValue);
    return {
      key: camelToTitle(key),
      before,
      after,
      beforeLong: this.isLongValue(before),
      afterLong: this.isLongValue(after),
    };
  }

  /**
   * A Clock-IT sync records how many entries it received, saved and could not match to a resource
   * in its after-state. They show next to From, To and Status even when the diff leaves them out.
   */
  private clockItCountFields(entry: ParsedAuditLogEntry): DiffField[] {
    if (entry.entityType !== 'CLOCKIT_SYNC' || !entry.afterState) return [];
    const afterState = entry.afterState;
    return CLOCKIT_COUNT_KEYS.filter(
      (key) => typeof afterState[key] === 'number' && !(entry.stateDiff && key in entry.stateDiff),
    ).map((key) => this.toDiffField(key, null, afterState[key]));
  }

  public formatAuditValue(v: unknown): string[] {
    if (v === null || v === undefined) return ['—'];
    if (Array.isArray(v)) {
      if (isJavaDateArray(v)) return [formatJavaDateArray(v as number[])];
      return v.length === 0 ? ['[ ]'] : v.map((item) => this.formatScalar(item));
    }
    return [this.formatScalar(v)];
  }

  private isLongValue(lines: string[]): boolean {
    return lines.some((line) => line.length > DIFF_VALUE_LONG_CHAR_THRESHOLD);
  }

  private formatScalar(v: unknown): string {
    if (v === null || v === undefined) return '—';
    if (typeof v === 'object') return JSON.stringify(v);
    return `${v as string | number | boolean | bigint}`;
  }

  private _inputsEqual(a: AuditLogPageInput, b: AuditLogPageInput): boolean {
    return JSON.stringify(a) === JSON.stringify(b);
  }

  private readonly parseEntry = (entry: AuditLogEntry): ParsedAuditLogEntry => ({
    ...entry,
    beforeState: entry.beforeState ? JSON.parse(entry.beforeState) : null,
    afterState: entry.afterState ? JSON.parse(entry.afterState) : null,
    stateDiff: entry.stateDiff ? JSON.parse(entry.stateDiff) : null,
  });
}
