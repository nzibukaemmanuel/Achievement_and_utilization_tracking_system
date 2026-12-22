import type {
  StabilitySyncInfo,
  StabilitySyncResult,
} from '@core/types/operational-stability.types';
import { formatDateTime } from '@helpers/date.utils';

export type StabilitySyncSummary = {
  kind: 'success' | 'info' | 'error';
  message: string;
};

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;

/** One toast for a PI-wide sync: what was synced and, if any, what failed and why. */
export function summarizeStabilitySync(
  results: readonly StabilitySyncResult[],
): StabilitySyncSummary {
  if (results.length === 0) {
    return { kind: 'info', message: 'This PI has no projects to sync.' };
  }
  const failed = results.filter((r) => r.syncStatus === 'FAILED');
  const partial = results.filter((r) => r.syncStatus === 'PARTIAL');
  // Partial and failed projects are not counted as synced, so the three counts add up to the total.
  const synced = results.length - failed.length - partial.length;
  if (failed.length === results.length) {
    return {
      kind: 'error',
      message: `Operational Stability could not be synced. ${firstReason(failed)}`.trim(),
    };
  }
  if (failed.length === 0 && partial.length === 0) {
    return {
      kind: 'success',
      message: `Operational Stability synced for ${plural(synced, 'project')}.`,
    };
  }
  const counts = [
    synced > 0 ? `${synced} synced` : '',
    partial.length > 0 ? `${partial.length} partial` : '',
    failed.length > 0 ? `${failed.length} failed` : '',
  ].filter(Boolean);
  return {
    kind: 'info',
    message:
      `Operational Stability sync finished for ${plural(results.length, 'project')}: ${counts.join(', ')}. ${firstReason([...failed, ...partial])}`.trim(),
  };
}

/** Summary for syncing one project. */
export function summarizeProjectStabilitySync(result: StabilitySyncResult): StabilitySyncSummary {
  if (result.syncStatus === 'FAILED') {
    return {
      kind: 'error',
      message:
        `Operational Stability could not be synced for ${result.project.name}. ${result.errorMessage ?? ''}`.trim(),
    };
  }
  if (result.syncStatus === 'PARTIAL') {
    return {
      kind: 'info',
      message:
        `Operational Stability is only partly available for ${result.project.name}. ${result.errorMessage ?? ''}`.trim(),
    };
  }
  return {
    kind: 'success',
    message: `Operational Stability synced for ${result.project.name}.`,
  };
}

function firstReason(rows: readonly StabilitySyncResult[]): string {
  const reason = rows.find((r) => r.errorMessage)?.errorMessage ?? '';
  return withHint(reason);
}

const FAILURE_HINTS: readonly { pattern: RegExp; hint: string }[] = [
  {
    pattern: /not in the service mapping/i,
    hint: 'Ask an SLA Monitor admin to map a service to this project.',
  },
  {
    pattern: /no probe data/i,
    hint: 'Check that SLA Monitor probes ran during this PI.',
  },
];

/** A short next step for the SLA Monitor failures the user can only fix outside AUTS, or ''. */
export function stabilityFailureHint(reason: string | null | undefined): string {
  if (!reason) return '';
  return FAILURE_HINTS.find((h) => h.pattern.test(reason))?.hint ?? '';
}

function withHint(reason: string): string {
  const hint = stabilityFailureHint(reason);
  return hint ? `${reason}. ${hint}` : reason;
}

const SYNC_STATUS_LABELS: Record<StabilitySyncInfo['syncStatus'], string> = {
  SUCCESS: 'Synced',
  PARTIAL: 'Partial',
  FAILED: 'Failed',
  PENDING: 'Pending',
};

/**
 * What the Project Scores table says about a project's last Operational Stability sync: how it
 * ended, why when it did not succeed, and when a sync last succeeded.
 */
export function formatStabilitySync(info: StabilitySyncInfo | undefined): string {
  if (!info) return 'Not synced yet';
  const lastSynced = info.lastSyncedAt ? formatDateTime(info.lastSyncedAt) : null;
  if (info.syncStatus === 'SUCCESS') {
    return lastSynced ? `Synced · ${lastSynced}` : 'Synced';
  }
  if (info.syncStatus === 'PENDING' && !lastSynced) return 'Not synced yet';
  return [
    SYNC_STATUS_LABELS[info.syncStatus],
    info.errorMessage ? withHint(info.errorMessage) : info.errorMessage,
    lastSynced ? `last synced ${lastSynced}` : null,
  ]
    .filter((part): part is string => part !== null)
    .join(' · ');
}

/** The text colour for that cell: red for a failed sync, amber for a partial one. */
export function stabilitySyncClass(info: StabilitySyncInfo | undefined): string {
  if (info?.syncStatus === 'FAILED') return 'text-brandError-700';
  if (info?.syncStatus === 'PARTIAL') return 'text-brandWarning-700';
  return '';
}
