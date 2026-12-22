import type {
  HeldStabilityChange,
  OperationalStabilityMetric,
  StabilitySyncInfo,
} from '@core/types/operational-stability.types';

/** The projects whose latest re-sync value is held for review instead of applied, by project id. */
export function heldChangesFrom(
  metrics: readonly OperationalStabilityMetric[],
): Record<string, HeldStabilityChange> {
  const changes: Record<string, HeldStabilityChange> = {};
  metrics.forEach((metric) => {
    if (metric.heldValue !== null) {
      changes[metric.project.id] = {
        current: metric.stabilityValue,
        held: metric.heldValue,
        heldAt: metric.heldAt,
      };
    }
  });
  return changes;
}

/** How each project's last Operational Stability sync ended, by project id. */
export function syncInfoFrom(
  metrics: readonly OperationalStabilityMetric[],
): Record<string, StabilitySyncInfo> {
  return Object.fromEntries(
    metrics.map((metric) => [
      metric.project.id,
      {
        syncStatus: metric.syncStatus,
        errorMessage: metric.errorMessage === '' ? null : metric.errorMessage,
        lastSyncedAt: metric.lastSyncedAt,
        lastAttemptAt: metric.lastAttemptAt,
      },
    ]),
  );
}

/** Shown when a failed or partial sync gave no reason. */
export const DEFAULT_UNSYNCED_REASON = 'Operation Stability was not synced';

/** The projects whose last sync failed or was only partial, by id, with the reason. */
export function unsyncedFrom(
  syncInfo: Readonly<Record<string, StabilitySyncInfo>>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(syncInfo)
      .filter(([, info]) => info.syncStatus === 'FAILED' || info.syncStatus === 'PARTIAL')
      .map(([projectId, info]) => [projectId, info.errorMessage ?? DEFAULT_UNSYNCED_REASON]),
  );
}
