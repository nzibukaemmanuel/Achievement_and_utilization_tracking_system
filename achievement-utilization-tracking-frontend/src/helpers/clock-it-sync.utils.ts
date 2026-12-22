import type { ClockItSyncAfterState, ClockItSyncStatus } from '@core/types/audit-log.types';

export type ClockItSyncDisplay = {
  status: ClockItSyncStatus;
  label: string;
  /** The backend's short failure message; null unless the sync failed and gave one. */
  error: string | null;
};

const STATUS_LABELS: Record<ClockItSyncStatus, string> = {
  SUCCESS: 'Success',
  FAILED: 'Failed',
};

/**
 * What the Last Synced section says about the latest Clock-IT sync. Null when the backend did not
 * record an outcome (entries written before it did), so nothing is claimed either way. The error
 * only shows for a failed sync, so a successful one never carries a message.
 */
export function describeClockItSync(
  summary: ClockItSyncAfterState | null | undefined,
): ClockItSyncDisplay | null {
  const status = summary?.status;
  if (status !== 'SUCCESS' && status !== 'FAILED') return null;
  const error = status === 'FAILED' ? (summary?.error?.trim() ?? '') : '';
  return { status, label: STATUS_LABELS[status], error: error || null };
}
