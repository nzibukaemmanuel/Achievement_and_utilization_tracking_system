import type { HeldStabilityChange } from '@core/types/operational-stability.types';
import { formatPercent } from '@helpers/math.utils';

/**
 * A project's Operational Stability cell when a re-sync value is held for review: the saved value,
 * an arrow, then the value that was not applied.
 */
export function formatHeldStability(change: HeldStabilityChange): string {
  return `${formatPercent(change.current)} → ${formatPercent(change.held)} (flagged for review)`;
}

/** The note above the table explaining flagged values. Empty when nothing is flagged. */
export function heldStabilityNote(count: number): string {
  if (count === 0) return '';
  const subject =
    count === 1
      ? 'The Operational Stability value of 1 project'
      : `The Operational Stability values of ${count} projects`;
  return (
    `${subject} changed in a re-sync after this PI was completed. ` +
    `The saved ${count === 1 ? 'value is' : 'values are'} kept, and the new ${count === 1 ? 'value is' : 'values are'} ` +
    `shown beside ${count === 1 ? 'it' : 'them'} (saved → new) as flagged for review. ` +
    'Nothing was applied.'
  );
}
